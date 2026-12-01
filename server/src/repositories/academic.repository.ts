import { prisma } from '@/lib/prisma';

const PROGRAM_DETAILS_INCLUDE = { _count: true } as const;

const DEPARTMENT_DETAILS_INCLUDE = {
  programs: { orderBy: { name: 'asc' }, include: PROGRAM_DETAILS_INCLUDE },
  _count: true,
} as const;

export const findDepartmentById = (departmentId: string) =>
  prisma.department.findUnique({ where: { id: departmentId } });

export const findAllDepartmentsWithPrograms = () =>
  prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: { programs: { orderBy: { name: 'asc' } } },
  });

export const findAllDepartmentsWithDetails = () =>
  prisma.department.findMany({
    orderBy: { name: 'asc' },
    include: DEPARTMENT_DETAILS_INCLUDE,
  });

export const findDepartmentWithDetails = (departmentId: string) =>
  prisma.department.findUnique({
    where: { id: departmentId },
    include: DEPARTMENT_DETAILS_INCLUDE,
  });

export const findProgramById = (programId: string) =>
  prisma.program.findUnique({
    where: { id: programId },
    include: PROGRAM_DETAILS_INCLUDE,
  });

/** Returns the raw dependency counts used by the safe-delete precheck. */
export const countDepartmentDependencies = (departmentId: string) =>
  prisma.department.findUnique({
    where: { id: departmentId },
    select: { _count: true },
  });

export const countProgramDependencies = (programId: string) =>
  prisma.program.findUnique({
    where: { id: programId },
    select: { _count: true },
  });

type DepartmentFields = { code?: string; name?: string };

export const createDepartmentWithAudit = (
  fields: Required<DepartmentFields>,
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const department = await tx.department.create({
      data: fields,
      include: DEPARTMENT_DETAILS_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        action: 'DEPARTMENT_CREATED',
        entityType: 'Department',
        entityId: department.id,
        actorId,
        metadata: { code: department.code, name: department.name },
      },
    });

    return department;
  });

export const updateDepartmentWithAudit = (
  departmentId: string,
  fields: DepartmentFields,
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const department = await tx.department.update({
      where: { id: departmentId },
      data: fields,
      include: DEPARTMENT_DETAILS_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        action: 'DEPARTMENT_UPDATED',
        entityType: 'Department',
        entityId: departmentId,
        actorId,
        metadata: { code: department.code, name: department.name },
      },
    });

    return department;
  });

export const deleteDepartmentWithAudit = (
  department: { id: string; code: string; name: string },
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const deleted = await tx.department.delete({ where: { id: department.id } });

    await tx.auditLog.create({
      data: {
        action: 'DEPARTMENT_DELETED',
        entityType: 'Department',
        entityId: department.id,
        actorId,
        metadata: { code: department.code, name: department.name },
      },
    });

    return deleted;
  });

type ProgramFields = { departmentId?: string; code?: string; name?: string };

export const createProgramWithAudit = (
  fields: Required<ProgramFields>,
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const program = await tx.program.create({
      data: fields,
      include: PROGRAM_DETAILS_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        action: 'PROGRAM_CREATED',
        entityType: 'Program',
        entityId: program.id,
        actorId,
        metadata: { code: program.code, name: program.name },
      },
    });

    return program;
  });

export const updateProgramWithAudit = (
  programId: string,
  fields: { code?: string; name?: string },
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const program = await tx.program.update({
      where: { id: programId },
      data: fields,
      include: PROGRAM_DETAILS_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        action: 'PROGRAM_UPDATED',
        entityType: 'Program',
        entityId: programId,
        actorId,
        metadata: { code: program.code, name: program.name },
      },
    });

    return program;
  });

export const deleteProgramWithAudit = (
  program: { id: string; code: string; name: string },
  actorId: string,
) =>
  prisma.$transaction(async (tx) => {
    const deleted = await tx.program.delete({ where: { id: program.id } });

    await tx.auditLog.create({
      data: {
        action: 'PROGRAM_DELETED',
        entityType: 'Program',
        entityId: program.id,
        actorId,
        metadata: { code: program.code, name: program.name },
      },
    });

    return deleted;
  });
