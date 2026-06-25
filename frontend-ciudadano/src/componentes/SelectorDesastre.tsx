import { Droplets, Mountain, Snowflake, CheckCircle2 } from 'lucide-react';

interface SelectorProps {
    seleccionado: string;
    alCambiar: (tipo: string) => void;
}

export const SelectorDesastre = ({ seleccionado, alCambiar }: SelectorProps) => {
    // Agregamos descripciones para que el ciudadano entienda mejor cada categoría
    const opciones = [
        {
            id: 'Inundación',
            nombre: 'Inundación / Desborde',
            descripcion: 'Acumulación inusual de agua o desborde de ríos cercanos.',
            Icono: Droplets,
            colorIcono: 'text-blue-500'
        },
        {
            id: 'Huaico',
            nombre: 'Huaico / Aluvión',
            descripcion: 'Desplazamiento violento de una gran masa de agua con lodo y rocas.',
            Icono: Mountain,
            colorIcono: 'text-amber-600'
        },
        {
            id: 'Helada',
            nombre: 'Helada / Frio extremo',
            descripcion: 'Bajas temperaturas que afectan personas, animales, cultivos o viviendas.',
            Icono: Snowflake,
            colorIcono: 'text-cyan-500'
        },
    ];

    return (
        <div className="space-y-5">
            {/* Cabecera del paso mejorada */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-black text-slate-900 tracking-wide uppercase flex items-center">
                    <span className="bg-slate-900 text-white w-6 h-6 flex items-center justify-center rounded-full text-xs mr-2 shadow-sm">
                        1
                    </span>
                    Clasificación del Incidente
                </h3>
                <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-2 py-1 rounded-md uppercase tracking-wider">
                    Paso Obligatorio
                </span>
            </div>

            {/* Grid de opciones rediseñado */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                {opciones.map((opc) => {
                    const esActivo = seleccionado === opc.id;
                    return (
                        <button
                            key={opc.id}
                            type="button"
                            onClick={() => alCambiar(opc.id)}
                            className={`relative flex flex-col items-start p-5 rounded-2xl border-2 transition-all duration-300 text-left group overflow-hidden ${esActivo
                                ? 'border-orange-500 bg-orange-50/30 shadow-md shadow-orange-500/10 scale-[1.02]'
                                : 'border-slate-100 bg-white hover:border-orange-300 hover:shadow-sm'
                                }`}
                        >
                            {/* Check de selección en la esquina */}
                            <div className={`absolute top-4 right-4 transition-opacity duration-300 ${esActivo ? 'opacity-100 text-orange-500' : 'opacity-0'}`}>
                                <CheckCircle2 size={22} className="fill-orange-100" />
                            </div>

                            {/* Contenedor del Icono */}
                            <div className={`p-3 rounded-xl mb-4 transition-colors duration-300 ${esActivo ? 'bg-white shadow-sm' : 'bg-slate-50 group-hover:bg-orange-50'}`}>
                                <opc.Icono size={28} className={esActivo ? opc.colorIcono : 'text-slate-400 group-hover:text-orange-400'} />
                            </div>

                            {/* Textos */}
                            <span className={`text-sm md:text-base font-bold mb-1.5 transition-colors ${esActivo ? 'text-slate-900' : 'text-slate-700'}`}>
                                {opc.nombre}
                            </span>
                            <span className="text-xs text-slate-500 leading-relaxed pr-2">
                                {opc.descripcion}
                            </span>

                            {/* Borde inferior decorativo cuando está activo */}
                            {esActivo && (
                                <div className="absolute bottom-0 left-0 w-full h-1 bg-orange-500"></div>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
