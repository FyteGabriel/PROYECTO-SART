import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, ShieldAlert, Loader2, Bot, Radio } from 'lucide-react';

interface AsistenteChatProps {
    abierto: boolean;
    setAbierto: (abierto: boolean) => void;
    mensajeExterno?: string | null;
}

export const AsistenteChat = ({ abierto, setAbierto, mensajeExterno }: AsistenteChatProps) => {
    const [mensajes, setMensajes] = useState([
        {
            de: 'bot',
            texto: 'Soy SART Junior. Puedo ayudarte con recomendaciones de emergencia, prevencion y primeros pasos mientras se atiende tu alerta.'
        }
    ]);
    const [input, setInput] = useState('');
    const [cargando, setCargando] = useState(false);
    const finalChatRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (mensajeExterno) {
            setMensajes(prev => [
                ...prev,
                { de: 'bot', texto: mensajeExterno }
            ]);
        }
    }, [mensajeExterno]);

    useEffect(() => {
        finalChatRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [mensajes, abierto, cargando]);

    const enviarMensaje = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || cargando) return;

        const textoUsuario = input.trim();
        const nuevosMensajes = [...mensajes, { de: 'usuario', texto: textoUsuario }];

        setMensajes(nuevosMensajes);
        setInput('');
        setCargando(true);

        try {
            const respuesta = await fetch('http://localhost:8000/api/v1/ia/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensaje: textoUsuario })
            });

            if (!respuesta.ok) throw new Error('Error al conectar con SART Junior');

            const data = await respuesta.json();
            setMensajes([...nuevosMensajes, { de: 'bot', texto: data.respuesta }]);
        } catch (error) {
            console.error(error);
            setMensajes([
                ...nuevosMensajes,
                { de: 'bot', texto: 'No se pudo conectar con SART Junior en este momento. Revisa que el backend este encendido e intenta nuevamente.' }
            ]);
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 font-sans">
            {!abierto && (
                <button
                    onClick={() => setAbierto(true)}
                    className="bg-slate-950 hover:bg-orange-600 text-white min-w-14 h-14 px-4 rounded-full flex items-center justify-center gap-2 shadow-2xl transition-transform hover:scale-105 border border-white/10"
                    aria-label="Abrir SART Junior"
                >
                    <MessageSquare size={24} />
                    <span className="hidden sm:inline text-sm font-bold">SART Junior</span>
                </button>
            )}

            {abierto && (
                <div className="bg-white w-[22rem] sm:w-[25rem] h-[34rem] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-fadeIn">
                    <div className="bg-slate-950 p-4 text-white flex justify-between items-center border-b border-orange-500/30">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/25">
                                <ShieldAlert size={22} className="text-white" />
                            </div>
                            <div>
                                <h3 className="font-black text-base tracking-tight">SART Junior</h3>
                                <div className="flex items-center space-x-1.5 mt-0.5">
                                    <Radio size={11} className={cargando ? 'text-amber-300 animate-pulse' : 'text-emerald-300'} />
                                    <span className="text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                                        {cargando ? 'Analizando evidencia' : 'Asistencia ciudadana'}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setAbierto(false)}
                            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                            aria-label="Cerrar chat"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-grow p-4 overflow-y-auto bg-slate-100 space-y-4">
                        {mensajes.map((m, i) => (
                            <div key={i} className={`flex ${m.de === 'usuario' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`p-3 rounded-2xl text-sm max-w-[88%] shadow-sm whitespace-pre-wrap leading-relaxed ${m.de === 'usuario'
                                    ? 'bg-slate-900 text-white rounded-br-md'
                                    : 'bg-white border border-slate-200 text-slate-700 rounded-bl-md'
                                    }`}>
                                    {m.de === 'bot' && (
                                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-600 mb-1">
                                            <Bot size={12} />
                                            SART Junior
                                        </div>
                                    )}
                                    {m.texto}
                                </div>
                            </div>
                        ))}

                        {cargando && (
                            <div className="flex justify-start">
                                <div className="p-3 rounded-2xl bg-white border border-slate-200 rounded-bl-md shadow-sm flex items-center space-x-2">
                                    <Loader2 size={14} className="animate-spin text-orange-500" />
                                    <span className="text-xs text-slate-500 animate-pulse">Evaluando la situacion...</span>
                                </div>
                            </div>
                        )}
                        <div ref={finalChatRef} />
                    </div>

                    <form onSubmit={enviarMensaje} className="p-3 bg-white border-t border-slate-200">
                        <div className="flex items-center bg-slate-50 rounded-xl overflow-hidden border border-slate-200 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 transition-all">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Escribe tu consulta de emergencia..."
                                disabled={cargando}
                                className="flex-grow p-3 bg-transparent text-sm outline-none text-slate-800 disabled:opacity-50"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || cargando}
                                className="mr-1 w-10 h-10 rounded-lg flex items-center justify-center bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
                                aria-label="Enviar mensaje"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};
