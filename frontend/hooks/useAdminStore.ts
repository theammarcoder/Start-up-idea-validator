import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AdminState {
    accessToken: string | null;
    refreshToken: string | null;
    admin: { email: string; role: string } | null;
    setTokens: (accessToken: string, refreshToken: string, admin: { email: string; role: string }) => void;
    clearTokens: () => void;
}

export const useAdminStore = create<AdminState>()(
    persist(
        (set) => ({
            accessToken: null,
            refreshToken: null,
            admin: null,
            setTokens: (accessToken, refreshToken, admin) => set({ accessToken, refreshToken, admin }),
            clearTokens: () => set({ accessToken: null, refreshToken: null, admin: null }),
        }),
        {
            name: 'admin-storage',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
