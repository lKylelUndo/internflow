import { prisma } from '@/lib/prisma';
import type { AdminCompanyFilters } from '@/types/admin';
import type { CreateCompanyRecord, UpdateCompanyRecord } from '@/types/company';

export const findAllCompanies = (filters: AdminCompanyFilters) =>
  prisma.company.findMany({
    where: {
      ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: 'insensitive' } },
              { address: { contains: filters.search, mode: 'insensitive' } },
              { contactEmail: { contains: filters.search, mode: 'insensitive' } },
              { contactNumber: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: { name: 'asc' },
    include: { department: true, _count: { select: { supervisors: true, internships: true } } },
  });

export const findCompaniesByDepartment = (departmentId: string) =>
  prisma.company.findMany({
    where: { departmentId },
    orderBy: { name: 'asc' },
    include: { _count: { select: { supervisors: true, internships: true } } },
  });

export const findCompanyById = (companyId: string) =>
  prisma.company.findUnique({ where: { id: companyId } });

export const findActiveCompanyByNameInDepartment = (companyName: string, departmentId: string) =>
  prisma.company.findFirst({
    where: {
      name: { equals: companyName.trim(), mode: 'insensitive' },
      departmentId,
      isActive: true,
    },
  });

export const findPublicCompaniesByDepartment = (departmentId: string) =>
  prisma.company.findMany({
    where: { departmentId, isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, address: true, description: true },
  });

export const createCompany = (input: CreateCompanyRecord) => prisma.company.create({ data: input });

export const updateCompany = (companyId: string, input: UpdateCompanyRecord) =>
  prisma.company.update({ where: { id: companyId }, data: input });
