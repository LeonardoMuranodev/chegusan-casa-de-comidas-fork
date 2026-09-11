import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api } from '../services/api'

const SESSION_STORAGE_KEY = 'chegusan_session'

interface User {
    id: string
    first_name: string
    last_name?: string
    email: string
    rol: 'usuario' | 'administrador'
}

interface AuthContextType {
    user: User | null
    login: (userData: User) => void
    logout: () => void
    isAuthenticated: boolean
    loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let cancelled = false

        const hasSessionFlag = localStorage.getItem(SESSION_STORAGE_KEY) === 'true'

        if (!hasSessionFlag) {
            setLoading(false)
            return
        }

        api.get<{ id: string; first_name: string; last_name?: string; email: string; rol: 'usuario' | 'administrador' }>('/auth/me')
            .then((res) => {
                if (!cancelled) setUser(res.data as unknown as User)
            })
            .catch(() => {
                if (!cancelled) {
                    setUser(null)
                    localStorage.removeItem(SESSION_STORAGE_KEY)
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const login = (userData: User) => {
        setUser(userData)
        setLoading(false)
        localStorage.setItem(SESSION_STORAGE_KEY, 'true')
    }

    const logout = () => {
        setUser(null)
        localStorage.removeItem(SESSION_STORAGE_KEY)
    }

    return (
        <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, loading }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
