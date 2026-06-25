import { User, ImagePlus, CheckCircle2, Trash2 } from 'lucide-react';
import { useState, useRef } from 'react';

interface Props {
    esParaTerceros: boolean;
    alCambiarSwitch: (val: boolean) => void;
    comentario: string;
    alCambiarComentario: (val: string) => void;
    onFotoTerceroChange?: (foto: string | null) => void;
    onTipoVisualTerceroChange?: (tipo: 'foto' | 'video' | null) => void;
}

export const ReporteTerceros = ({ esParaTerceros, alCambiarSwitch, comentario, alCambiarComentario, onFotoTerceroChange, onTipoVisualTerceroChange }: Props) => {
    const [fotoTercero, setFotoTercero] = useState<string | null>(null);
    const [tipoVisual, setTipoVisual] = useState<'foto' | 'video' | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const manejarSubidaArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type.startsWith('video/')) {
            const url = URL.createObjectURL(file);
            const video = document.createElement('video');
            video.preload = 'metadata';
            video.muted = true;
            video.playsInline = true;
            video.src = url;

            video.onloadedmetadata = () => {
                video.currentTime = Math.min(1, Math.max(0, video.duration / 3 || 0));
            };

            video.onseeked = () => {
                const MAX = 1024;
                const ratio = Math.min(MAX / video.videoWidth, MAX / video.videoHeight, 1);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(video.videoWidth * ratio);
                canvas.height = Math.round(video.videoHeight * ratio);
                canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
                setFotoTercero(dataUrl);
                setTipoVisual('video');
                onFotoTerceroChange?.(dataUrl);
                onTipoVisualTerceroChange?.('video');
                URL.revokeObjectURL(url);
            };

            video.onerror = () => {
                URL.revokeObjectURL(url);
                alert('No se pudo leer el video. Intenta con otro archivo visual.');
            };
            e.target.value = '';
            return;
        }

        // Comprimir y convertir a base64 real (no objectURL)
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const MAX = 1024;
                const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * ratio);
                canvas.height = Math.round(img.height * ratio);
                canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
                setFotoTercero(dataUrl);
                setTipoVisual('foto');
                onFotoTerceroChange?.(dataUrl);
                onTipoVisualTerceroChange?.('foto');
            };
            img.src = ev.target?.result as string;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const quitarFoto = () => {
        setFotoTercero(null);
        setTipoVisual(null);
        onFotoTerceroChange?.(null);
        onTipoVisualTerceroChange?.(null);
    };

    return (
        <div className="space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                    <h3 className="font-bold text-slate-900 text-sm flex items-center">
                        <User size={16} className="mr-2 text-slate-500" />
                        ¿Reportas por otra persona?
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Activa si la emergencia no te ocurre a ti directamente.</p>
                </div>

                <button
                    type="button"
                    onClick={() => alCambiarSwitch(!esParaTerceros)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 ${esParaTerceros ? 'bg-red-600' : 'bg-slate-300'}`}
                >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${esParaTerceros ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
            </div>

            {esParaTerceros && (
                <div className="animate-fadeIn space-y-4 flex-grow flex flex-col">
                    <textarea
                        value={comentario}
                        onChange={(e) => alCambiarComentario(e.target.value)}
                        placeholder="Describe brevemente la situación de la persona afectada..."
                        className="w-full p-4 rounded-xl border border-slate-200 bg-white text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all flex-grow min-h-[100px] resize-none"
                    />

                    <div className="border border-slate-200 border-dashed rounded-xl p-4 bg-slate-50 flex flex-col items-center justify-center text-center">
                        <input
                            type="file"
                            accept="image/*,video/*"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={manejarSubidaArchivo}
                        />

                        {fotoTercero ? (
                            <div className="relative w-full h-24 rounded-lg overflow-hidden group">
                                <img src={fotoTercero} alt="Evidencia Tercero" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button type="button" onClick={quitarFoto}
                                        className="text-white text-xs font-bold px-3 py-1 bg-red-600 rounded-full flex items-center">
                                        <Trash2 size={12} className="mr-1" /> Quitar
                                    </button>
                                </div>
                                <div className="absolute bottom-1 right-1 bg-emerald-600 rounded-full p-1">
                                    <CheckCircle2 size={14} className="text-white" />
                                </div>
                                <div className="absolute left-1 bottom-1 bg-white/90 rounded-full px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    {tipoVisual === 'video' ? 'Video listo' : 'Foto lista'}
                                </div>
                            </div>
                        ) : (
                            <>
                                <ImagePlus size={28} className="text-slate-400 mb-2" />
                                <p className="text-xs text-slate-500 mb-3">Adjunte foto o video para el cruce multimodal</p>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold hover:bg-slate-100 transition-colors"
                                >
                                    Subir Foto o Video
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
