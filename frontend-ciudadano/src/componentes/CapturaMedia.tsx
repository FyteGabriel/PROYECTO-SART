import { useState, useRef } from 'react';
import { Mic, Square, Trash2, CheckCircle2, ImagePlus, Camera, X, Video } from 'lucide-react';

interface CapturaMediaProps {
    tipoDesastre?: string;
    onFotoChange?: (foto: string | null) => void;
    onTipoVisualChange?: (tipo: 'foto' | 'video' | null) => void;
    onAudioChange?: (blob: Blob | null, mimeType: string) => void;
}

export const CapturaMedia = ({ onFotoChange, onTipoVisualChange, onAudioChange }: CapturaMediaProps) => {
    const [foto, setFoto] = useState<string | null>(null);
    const [tipoVisual, setTipoVisual] = useState<'foto' | 'video' | null>(null);
    const [grabando, setGrabando] = useState(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [camaraActiva, setCamaraActiva] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const inputGaleriaRef = useRef<HTMLInputElement>(null);

    // --- Comprime imagen antes de guardar ---
    const comprimirYGuardar = (archivo: File) => {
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
                setFoto(dataUrl);
                setTipoVisual('foto');
                onFotoChange?.(dataUrl);
                onTipoVisualChange?.('foto');
            };
            img.src = ev.target?.result as string;
        };
        reader.readAsDataURL(archivo);
    };

    const extraerFrameVideo = (archivo: File) => {
        const url = URL.createObjectURL(archivo);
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
            setFoto(dataUrl);
            setTipoVisual('video');
            onFotoChange?.(dataUrl);
            onTipoVisualChange?.('video');
            URL.revokeObjectURL(url);
        };

        video.onerror = () => {
            URL.revokeObjectURL(url);
            alert('No se pudo leer el video. Intenta con otro archivo visual.');
        };
    };

    const manejarArchivoGaleria = (e: React.ChangeEvent<HTMLInputElement>) => {
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        if (archivo.type.startsWith('video/')) {
            extraerFrameVideo(archivo);
        } else {
            comprimirYGuardar(archivo);
        }
        e.target.value = '';
    };

    // --- Cámara usando getUserMedia (funciona en móvil y desktop) ---
    const iniciarCamara = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setCamaraActiva(true);
            }
        } catch {
            // Si falla con cámara trasera, intentar cualquier cámara
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setCamaraActiva(true);
                }
            } catch {
                alert('No se pudo abrir la cámara. Usa "Galería" para seleccionar una foto.');
            }
        }
    };

    const capturarFotoDeCamara = () => {
        if (!videoRef.current) return;
        const canvas = document.createElement('canvas');
        const MAX = 1024;
        const ratio = Math.min(MAX / videoRef.current.videoWidth, MAX / videoRef.current.videoHeight, 1);
        canvas.width = Math.round(videoRef.current.videoWidth * ratio);
        canvas.height = Math.round(videoRef.current.videoHeight * ratio);
        canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        setFoto(dataUrl);
        setTipoVisual('foto');
        onFotoChange?.(dataUrl);
        onTipoVisualChange?.('foto');
        cerrarCamara();
    };

    const cerrarCamara = () => {
        if (videoRef.current?.srcObject) {
            (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
        }
        setCamaraActiva(false);
    };

    const descartarFoto = () => {
        setFoto(null);
        setTipoVisual(null);
        onFotoChange?.(null);
        onTipoVisualChange?.(null);
    };

    // --- Audio: detecta formato real del navegador ---
    const iniciarGrabacion = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : MediaRecorder.isTypeSupported('audio/webm')
                ? 'audio/webm'
                : 'audio/ogg;codecs=opus';

            const mediaRecorder = new MediaRecorder(stream, { mimeType });
            mediaRecorderRef.current = mediaRecorder;
            const chunks: Blob[] = [];
            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: mimeType });
                setAudioUrl(URL.createObjectURL(blob));
                onAudioChange?.(blob, mimeType);
                stream.getTracks().forEach(t => t.stop());
            };
            mediaRecorder.start();
            setGrabando(true);
        } catch {
            alert('No se pudo acceder al micrófono. Revisa los permisos.');
        }
    };

    const detenerGrabacion = () => {
        mediaRecorderRef.current?.stop();
        setGrabando(false);
    };

    const descartarAudio = () => {
        setAudioUrl(null);
        onAudioChange?.(null, '');
    };

    return (
        <div className="space-y-4">
            {/* Input galería sin capture */}
            <input ref={inputGaleriaRef} type="file" accept="image/*,video/*" className="hidden" onChange={manejarArchivoGaleria} />

            <div className="border-b border-slate-200 pb-2">
                <h3 className="text-sm font-bold text-slate-800 tracking-wide uppercase">
                    2. Evidencia Multimedia (Opcional)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                    Puedes enviar foto, video, audio o combinarlos para mejorar la recomendacion.
                </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

                {/* ===== Panel Foto ===== */}
                <div className="border border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center justify-center min-h-[180px] relative overflow-hidden">

                    {/* Foto capturada */}
                    {foto && !camaraActiva && (
                        <div className="w-full h-full flex flex-col items-center justify-center">
                            <img src={foto} alt="Evidencia" className="absolute inset-0 w-full h-full object-cover opacity-60 rounded-xl" />
                            <div className="relative z-10 flex flex-col items-center bg-white/85 backdrop-blur-sm rounded-xl px-4 py-3 shadow text-center">
                                <CheckCircle2 className="text-emerald-600 mb-1" size={26} />
                                <span className="text-emerald-800 font-bold text-sm">
                                    {tipoVisual === 'video' ? 'Video listo' : 'Foto lista'}
                                </span>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {tipoVisual === 'video' ? 'Se analizara un fotograma clave' : 'Se analizara al enviar'}
                                </p>
                                <div className="flex space-x-2 mt-2">
                                    <button type="button" onClick={iniciarCamara}
                                        className="text-slate-600 text-xs font-semibold hover:text-slate-900 bg-white border border-slate-200 px-2 py-1 rounded-full">
                                        Nueva foto
                                    </button>
                                    <button type="button" onClick={descartarFoto}
                                        className="text-red-600 text-xs font-semibold hover:text-red-800 bg-white border border-red-200 px-2 py-1 rounded-full">
                                        <Trash2 size={12} className="inline mr-1" />Quitar
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Vista de cámara activa */}
                    {camaraActiva && (
                        <div className="w-full flex flex-col items-center p-3">
                            <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg bg-black mb-3 max-h-40 object-cover" />
                            <div className="flex space-x-2">
                                <button type="button" onClick={capturarFotoDeCamara}
                                    className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center hover:bg-slate-700">
                                    <Camera size={15} className="mr-2" /> Capturar
                                </button>
                                <button type="button" onClick={cerrarCamara}
                                    className="bg-white border border-slate-300 text-slate-600 px-3 py-2 rounded-lg text-sm hover:bg-slate-100">
                                    <X size={15} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Sin foto y sin cámara */}
                    {!foto && !camaraActiva && (
                        <div className="flex flex-col items-center space-y-3 w-full px-4 py-4">
                            <button type="button" onClick={iniciarCamara}
                                className="w-full flex items-center justify-center space-x-2 bg-slate-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-700 transition-all shadow">
                                <Video size={17} />
                                <span>Tomar Foto</span>
                            </button>
                            <button type="button" onClick={() => inputGaleriaRef.current?.click()}
                                className="w-full flex items-center justify-center space-x-2 border border-slate-300 text-slate-600 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-100 transition-all">
                                <ImagePlus size={16} />
                                <span>Subir Foto o Video</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* ===== Panel Audio ===== */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col items-center justify-center min-h-[180px]">
                    {audioUrl ? (
                        <div className="w-full flex flex-col items-center">
                            <CheckCircle2 className="text-emerald-600 mb-2" size={26} />
                            <span className="text-emerald-800 font-bold text-sm mb-2">Audio grabado</span>
                            <audio src={audioUrl} controls className="w-full max-w-[200px] h-8 mb-3" />
                            <p className="text-xs text-slate-500 mb-2">Se transcribira al enviar</p>
                            <button type="button" onClick={descartarAudio}
                                className="text-red-600 flex items-center text-xs font-semibold hover:text-red-800">
                                <Trash2 size={13} className="mr-1" /> Eliminar Audio
                            </button>
                        </div>
                    ) : grabando ? (
                        <div className="flex flex-col items-center">
                            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center animate-pulse mb-3">
                                <Mic className="text-red-600" size={24} />
                            </div>
                            <p className="text-xs text-red-600 font-bold mb-3 animate-pulse">Grabando...</p>
                            <button type="button" onClick={detenerGrabacion}
                                className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center hover:bg-red-700">
                                <Square size={15} className="mr-2 fill-current" /> Detener
                            </button>
                        </div>
                    ) : (
                        <button type="button" onClick={iniciarGrabacion}
                            className="flex flex-col items-center text-slate-500 hover:text-slate-900 transition-all py-4">
                            <Mic size={36} className="text-slate-400 mb-2" />
                            <span className="text-sm font-bold">Grabar Audio</span>
                            <span className="text-xs text-slate-400">Describe el incidente en voz</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
