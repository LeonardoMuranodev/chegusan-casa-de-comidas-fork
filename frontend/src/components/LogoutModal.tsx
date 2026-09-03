import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LogoutModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
    const { logout } = useAuth();
    const navigate = useNavigate();

    if (!isOpen) return null;

    const handleLogout = async () => {
        try {
            await api.post('/auth/logout');
        } catch (err) {
            console.error('Error durante el cierre de sesión:', err);
        } finally {
            // Siempre borramos local store y enviamos a login
            logout();
            onClose();
            navigate('/login');
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#0F0F0F]/80 backdrop-blur-md">
            <div className="bg-[rgba(255,251,234,0.05)] backdrop-blur-xl border border-[rgba(255,251,234,0.13)] p-6 rounded-[28px] max-w-sm w-full text-center text-[#FFFBEA] shadow-2xl">
                <h3 className="font-display text-2xl font-bold uppercase mb-2">¿Cerrar Sesión?</h3>
                <p className="text-sm opacity-80 mb-6 font-bold">Se detendrá tu sesión actual de pedidos.</p>
                <div className="flex justify-center gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-white text-ink border-[1.5px] border-[#1A1A1A] font-bold py-3 rounded-full hover:bg-zinc-200 transition"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleLogout}
                        className="flex-1 bg-brand text-white border-[1.5px] border-brand font-bold py-3 rounded-full hover:opacity-90 transition"
                    >
                        Cerrar sesión
                    </button>
                </div>
            </div>
        </div>
    );
}
