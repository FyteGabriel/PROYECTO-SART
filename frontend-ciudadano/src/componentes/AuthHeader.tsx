import { useState } from 'react';

export const AuthHeader = () => {
    const [sesionIniciada, setSesionIniciada] = useState(false);

    return (
        <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 lg:px-8 py-4 flex items-center justify-between">

                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-red-600 text-white rounded-lg flex items-center justify-center font-bold text-xl shadow-md">
                        S
                    </div>
                    <div className="flex flex-col">
                        <span className="text-lg font-black tracking-tight text-slate-900">SART JUNÍN</span>
                        <span className="text-xs text-slate-500 font-medium hidden sm:block">Plataforma de Emergencias y Monitoreo</span>
                    </div>
                </div>

                <button
                    onClick={() => setSesionIniciada(!sesionIniciada)}
                    className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${sesionIniciada
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-lg'
                        }`}
                >
                    {sesionIniciada ? 'Mi Perfil' : 'Acceder'}
                </button>
            </div>
        </header>
    );
};
