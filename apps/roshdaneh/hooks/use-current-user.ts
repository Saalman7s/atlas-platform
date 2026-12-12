'use client'

export function useCurrentUser() {
  return {
    user: {
      id: 'admin',
      name: 'مدیر',
      username: 'admin',
      role: 'ADMIN',
      modules: [] as string[],
      tenantId: undefined,
    },
    isLoading: false,
    isAuthenticated: true,
  }
}