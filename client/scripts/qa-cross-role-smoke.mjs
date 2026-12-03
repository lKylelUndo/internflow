/**
 * Cross-role browser smoke test.
 *
 * Requires the client and API to be running, plus QA accounts for each role:
 *   QA_ADMIN_EMAIL / QA_ADMIN_PASSWORD
 *   QA_DEAN_EMAIL / QA_DEAN_PASSWORD
 *   QA_STUDENT_EMAIL / QA_STUDENT_PASSWORD
 *   QA_SUPERVISOR_EMAIL / QA_SUPERVISOR_PASSWORD
 *
 * Optional:
 *   QA_BASE_URL      default http://localhost:3000
 *   QA_API_URL       default http://localhost:8000
 *   QA_CHROME_CHANNEL default chrome
 *   QA_CHROME_PATH   explicit Chrome executable path
 */
import { chromium, request as playwrightRequest } from "playwright-core"

const APP = process.env.QA_BASE_URL ?? "http://localhost:3000"
const API = process.env.QA_API_URL ?? "http://localhost:8000"
const CHROME_CHANNEL = process.env.QA_CHROME_CHANNEL ?? "chrome"
const CHROME_PATH = process.env.QA_CHROME_PATH

const ROLES = [
  {
    key: "admin",
    email: process.env.QA_ADMIN_EMAIL,
    password: process.env.QA_ADMIN_PASSWORD,
    pages: [
      "/admin/dashboard",
      "/admin/deans",
      "/admin/academic",
      "/admin/deployments",
      "/admin/companies",
      "/admin/supervisors",
    ],
  },
  {
    key: "dean",
    email: process.env.QA_DEAN_EMAIL,
    password: process.env.QA_DEAN_PASSWORD,
    pages: [
      "/dean/dashboard",
      "/dean/deployments",
      "/dean/progress",
      "/dean/supervisors",
      "/dean/students",
      "/dean/companies",
      "/dean/requirements",
    ],
  },
  {
    key: "student",
    email: process.env.QA_STUDENT_EMAIL,
    password: process.env.QA_STUDENT_PASSWORD,
    pages: [
      "/student/dashboard",
      "/student/internships",
      "/student/applications",
      "/student/deployment",
    ],
  },
  {
    key: "supervisor",
    email: process.env.QA_SUPERVISOR_EMAIL,
    password: process.env.QA_SUPERVISOR_PASSWORD,
    pages: [
      "/supervisor/dashboard",
      "/supervisor/applications",
      "/supervisor/deployments",
      "/supervisor/internships",
      "/supervisor/attendance",
      "/supervisor/reports",
      "/supervisor/evaluations",
    ],
  },
]

const steps = []
const consoleErrors = []
const pageErrors = []

function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

function attach(page, roleKey) {
  page.on("console", (message) => {
    if (message.type() !== "error") return
    consoleErrors.push({ role: roleKey, url: page.url(), text: message.text(), location: message.location() })
  })
  page.on("pageerror", (error) => pageErrors.push({ role: roleKey, url: page.url(), message: error.message, stack: error.stack }))
}

async function waitForHydration(page) {
  await page.waitForFunction(() => {
    const main = document.querySelector("main")
    return Boolean(main && Object.keys(main).some((key) => key.startsWith("__reactFiber$")))
  }, null, { timeout: 20000 })
  await page.waitForTimeout(250)
}

async function checkPage(page, roleKey, pagePath) {
  await page.goto(`${APP}${pagePath}`, { waitUntil: "networkidle" })
  await waitForHydration(page)
  await page.locator("h1").first().waitFor()

  const title = await page.title()
  ensure(title.includes("InternFlow"), `${pagePath} title missing InternFlow: ${title}`)
  ensure(!title.includes("·"), `${pagePath} title still uses a middle dot: ${title}`)

  const nav = page.locator('nav[aria-label="Portal"]')
  const active = (await nav.locator('[aria-current="page"]').innerText()).trim()
  ensure(active.length > 0, `${pagePath} has no active nav item`)
}

async function login(role) {
  const context = await playwrightRequest.newContext()
  const response = await context.post(`${API}/api/auth/v1/login`, {
    data: { email: role.email, password: role.password },
  })
  const body = await response.text()
  ensure(response.ok(), `${role.key} login failed: ${response.status()} ${body}`)
  const state = await context.storageState()
  await context.dispose()
  return state
}

async function main() {
  const missing = ROLES.flatMap((role) => [
    role.email ? null : `QA_${role.key.toUpperCase()}_EMAIL`,
    role.password ? null : `QA_${role.key.toUpperCase()}_PASSWORD`,
  ]).filter(Boolean)

  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`)
    process.exit(1)
  }

  const browser = await chromium.launch(
    CHROME_PATH
      ? { executablePath: CHROME_PATH, headless: true }
      : { channel: CHROME_CHANNEL, headless: true },
  )

  try {
    for (const role of ROLES) {
      const started = Date.now()
      try {
        const state = await login(role)
        steps.push({ name: `${role.key}: login`, ok: true, ms: Date.now() - started })
        console.log(`PASS ${role.key}: login`)

        const context = await browser.newContext({ storageState: state, viewport: { width: 1440, height: 1000 } })
        const page = await context.newPage()
        page.setDefaultTimeout(20000)
        attach(page, role.key)

        try {
          for (const pagePath of role.pages) {
            const pageStarted = Date.now()
            await checkPage(page, role.key, pagePath)
            steps.push({ name: `${role.key}: ${pagePath}`, ok: true, ms: Date.now() - pageStarted })
            console.log(`PASS ${role.key}: ${pagePath}`)
          }

          if (role.key === "student") {
            const pageStarted = Date.now()
            await page.goto(`${APP}/student/dashboard`, { waitUntil: "networkidle" })
            await waitForHydration(page)
            const link = page.locator('aside[aria-label="Workspace"]').getByRole("link", { name: "Supervisor evaluation", exact: true })
            ensure((await link.getAttribute("href")) === "/student/deployment#evaluation", "Evaluation link href is wrong")
            await link.click()
            await page.waitForURL("**/student/deployment#evaluation")
            await waitForHydration(page)
            ensure(new URL(page.url()).hash === "#evaluation", "Evaluation link did not preserve the hash")
            steps.push({ name: "student: evaluation deep link", ok: true, ms: Date.now() - pageStarted })
            console.log("PASS student: evaluation deep link")
          }
        } finally {
          await context.close()
        }
      } catch (error) {
        steps.push({ name: `${role.key}: smoke`, ok: false, error: error.message })
        console.log(`FAIL ${role.key}: ${error.message}`)
      }
    }
  } finally {
    await browser.close()
  }

  console.log(JSON.stringify({ ok: steps.every((step) => step.ok) && consoleErrors.length === 0 && pageErrors.length === 0, steps, consoleErrors, pageErrors }, null, 2))

  if (steps.some((step) => !step.ok)) process.exitCode = 1
  if (consoleErrors.length > 0) process.exitCode = 1
  if (pageErrors.length > 0) process.exitCode = 1
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
