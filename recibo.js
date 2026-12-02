/**
 * =================================================================
 * MODELO DE RECIBO DE SUELDO
 * =================================================================
 *
 * Única fuente de cálculo para todas las calculadoras. Replica el orden
 * y las reglas del recibo de sueldo:
 *
 *   Sueldo básico            = horas normales × valor hora
 *   Sueldo nocturno          = horas nocturnas × valor hora × 1.3
 *   Antigüedad               = (normales + nocturnas) × valor antigüedad por hora
 *   Adicional sobre básico   = % × (básico + nocturno + antigüedad)
 *   Horas sábado 100%        = horas × (valor hora + antigüedad) × 1.2 × 2
 *   Nocturnas 50% / 100%     = horas × (valor hora × 1.3 + antigüedad) × 1.2045 × 1.5 / 2
 *   Feriados                 = horas × (valor hora + antigüedad) × 1.2
 *   Presentismo              = % × suma de todo lo anterior
 *   A cta. futuros aumentos  = 30% del importe de presentismo
 *   Descuentos               = 11% + 3% + 3% + 2% + 1% sobre el bruto
 *   Redondeo                 = ajusta el neto a pesos enteros
 */

const RECIBO_CONFIG = {
    // Porcentaje del importe de presentismo que se paga como "A cta. futuros aumentos"
    A_CUENTA_PCT: 30,
    DESCUENTOS: [
        { clave: 'jubilacion', nombre: 'Jubilación', pct: 11, enteros: true },
        { clave: 'pami', nombre: 'Ley 19.032 (PAMI)', pct: 3 },
        { clave: 'obraSocial', nombre: 'Obra Social', pct: 3 },
        { clave: 'sindical', nombre: 'Cuota Sindical - A.O.T.', pct: 2 },
        { clave: 'fas', nombre: 'F.A.S. AOT', pct: 1 }
    ]
};

const reciboR2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

function horasReciboVacias() {
    return { normales: 0, nocturnas: 0, sabado100: 0, noc50: 0, noc100: 0, feriado: 0, extras50: 0 };
}

/**
 * @param {Object} entrada
 *   tramos: [{ valorHora, valorAntiguedad, horas, adicionalPct? }]  (un tramo por día/mes con valores distintos)
 *   o bien valorHora, valorAntiguedad y horas para un único tramo.
 *   adicionalPct: porcentaje de adicional sobre básico (ej. 20)
 *   presentismoPct: fracción (ej. 0.20)
 * @param {Object} opciones
 *   exacto: no redondea jubilación ni neto (para totales parciales por día)
 */
function calcularRecibo(entrada, opciones = {}) {
    const exacto = !!opciones.exacto;
    const tramos = entrada.tramos || [{
        valorHora: entrada.valorHora,
        valorAntiguedad: entrada.valorAntiguedad,
        horas: entrada.horas
    }];
    const adicionalDefault = entrada.adicionalPct || 0;
    const presentismoPct = entrada.presentismoPct || 0;

    const acum = {};
    const sumar = (clave, unidad, monto) => {
        if (!acum[clave]) acum[clave] = { unidad: 0, monto: 0 };
        acum[clave].unidad += unidad;
        acum[clave].monto += monto;
    };

    tramos.forEach(t => {
        const vh = t.valorHora || 0;
        const va = t.valorAntiguedad || 0;
        const h = Object.assign(horasReciboVacias(), t.horas);
        const adicionalPct = t.adicionalPct !== undefined ? t.adicionalPct : adicionalDefault;

        const basico = reciboR2(h.normales * vh);
        const nocturno = reciboR2(h.nocturnas * vh * 1.3);
        const antiguedad = reciboR2((h.normales + h.nocturnas) * va);
        const baseNocturna = (vh + va + vh * 0.3) * 1.2045;

        sumar('basico', h.normales, basico);
        sumar('nocturno', h.nocturnas, nocturno);
        sumar('antiguedad', h.normales + h.nocturnas, antiguedad);
        sumar('adicional', 0, reciboR2((basico + nocturno + antiguedad) * adicionalPct / 100));
        sumar('adicionalBase', 0, basico + nocturno + antiguedad);
        sumar('sabado100', h.sabado100, reciboR2(h.sabado100 * (vh + va) * 1.2 * 2));
        sumar('noc50', h.noc50, reciboR2(h.noc50 * baseNocturna * 1.5));
        sumar('noc100', h.noc100, reciboR2(h.noc100 * baseNocturna * 2));
        sumar('extras50', h.extras50, reciboR2(h.extras50 * vh * 1.5));
        sumar('feriados', h.feriado, reciboR2(h.feriado * (vh + va) * 1.2));
    });

    const m = clave => reciboR2(acum[clave] ? acum[clave].monto : 0);
    const u = clave => (acum[clave] ? acum[clave].unidad : 0);
    const promedio = clave => (u(clave) > 0 ? m(clave) / u(clave) : 0);

    const haberes = [
        { clave: 'basico', nombre: 'Sueldo Básico', unidad: u('basico'), tipoUnidad: 'h', base: promedio('basico'), monto: m('basico') },
        { clave: 'nocturno', nombre: 'Sueldo Nocturno', unidad: u('nocturno'), tipoUnidad: 'h', base: promedio('nocturno'), monto: m('nocturno') },
        { clave: 'antiguedad', nombre: 'Antigüedad', unidad: u('antiguedad'), tipoUnidad: 'h', base: promedio('antiguedad'), monto: m('antiguedad') },
        { clave: 'adicional', nombre: 'Adicional Sobre Básico', unidad: adicionalDefault, tipoUnidad: '%', base: m('adicionalBase'), monto: m('adicional'), aprox: true },
        { clave: 'sabado100', nombre: 'Horas Sábado 100 %', unidad: u('sabado100'), tipoUnidad: 'h', base: promedio('sabado100'), monto: m('sabado100') },
        { clave: 'noc50', nombre: 'Horas Nocturnas 50 %', unidad: u('noc50'), tipoUnidad: 'h', base: promedio('noc50'), monto: m('noc50'), aprox: true },
        { clave: 'noc100', nombre: 'Horas Nocturnas 100 %', unidad: u('noc100'), tipoUnidad: 'h', base: promedio('noc100'), monto: m('noc100'), aprox: true },
        { clave: 'extras50', nombre: 'Horas Extras 50 %', unidad: u('extras50'), tipoUnidad: 'h', base: promedio('extras50'), monto: m('extras50') }
    ];
    const feriados = { clave: 'feriados', nombre: 'Feriados', unidad: u('feriados'), tipoUnidad: 'h', base: promedio('feriados'), monto: m('feriados') };

    const subtotal = reciboR2(haberes.concat(feriados).reduce((s, c) => s + c.monto, 0));
    const presentismo = reciboR2(subtotal * presentismoPct);
    const aCuenta = reciboR2(presentismo * RECIBO_CONFIG.A_CUENTA_PCT / 100);
    const bruto = reciboR2(subtotal + presentismo + aCuenta);

    const presentismoConcepto = {
        clave: 'presentismo', nombre: 'Presentismo y Asistencia Jornal',
        unidad: presentismoPct * 100, tipoUnidad: '%', base: subtotal, monto: presentismo
    };
    const aCuentaConcepto = {
        clave: 'aCuenta', nombre: 'A cta. Futuros Aumentos',
        unidad: RECIBO_CONFIG.A_CUENTA_PCT, tipoUnidad: '%', base: presentismo, monto: aCuenta
    };

    const descuentos = RECIBO_CONFIG.DESCUENTOS.map(d => {
        const bruto100 = bruto * d.pct / 100;
        return {
            clave: d.clave, nombre: d.nombre, unidad: d.pct, tipoUnidad: '%', base: bruto,
            monto: -(d.enteros && !exacto ? Math.round(bruto100) : reciboR2(bruto100))
        };
    });
    const totalDescuentos = reciboR2(descuentos.reduce((s, d) => s + d.monto, 0));
    const netoSinRedondeo = reciboR2(bruto + totalDescuentos);
    const neto = exacto ? netoSinRedondeo : Math.round(netoSinRedondeo);
    const redondeo = reciboR2(neto - netoSinRedondeo);

    // Orden del recibo: el presentismo se lista antes de los feriados
    const conceptos = haberes.concat([presentismoConcepto, feriados, aCuentaConcepto], descuentos);
    const porClave = {};
    conceptos.forEach(c => { porClave[c.clave] = c; });

    return {
        conceptos, porClave, subtotal, presentismo, aCuenta, bruto,
        descuentos, totalDescuentos, redondeo, neto,
        netoExacto: netoSinRedondeo
    };
}

// =================================================================
// PRESENTACIÓN DEL DETALLE (sección desplegable)
// =================================================================

const reciboFmt = n => n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function detalleReciboAbierto(contenedor) {
    const d = contenedor && contenedor.querySelector('.detalle-recibo');
    return !!(d && d.open);
}

/**
 * Tabla con los conceptos del recibo (solo los que tienen importe),
 * el bruto, los descuentos, el redondeo y el neto.
 */
function renderTablaRecibo(recibo) {
    const fila = c => {
        const unidad = c.unidad ? `${reciboFmt(c.unidad)}${c.tipoUnidad === '%' ? ' %' : ''}` : '';
        const base = c.base ? reciboFmt(c.base) : '';
        const negativo = c.monto < 0 ? ' recibo-negativo' : '';
        return `<tr>
            <td>${c.nombre}</td>
            <td class="recibo-num">${unidad}</td>
            <td class="recibo-num">${base}</td>
            <td class="recibo-num${negativo}">${reciboFmt(c.monto)}</td>
        </tr>`;
    };

    const haberes = recibo.conceptos.filter(c => c.monto > 0 || (c.clave === 'presentismo' && c.unidad > 0));
    const descuentos = recibo.conceptos.filter(c => c.monto < 0);

    let html = `<table class="recibo-tabla">
        <thead><tr><th>Concepto</th><th>Unidad</th><th>Base</th><th>Monto</th></tr></thead>
        <tbody>
            ${haberes.map(fila).join('')}
            <tr class="recibo-total"><td colspan="3">Sueldo bruto</td><td class="recibo-num">${reciboFmt(recibo.bruto)}</td></tr>
            ${descuentos.map(fila).join('')}`;
    if (recibo.redondeo !== 0) {
        html += `<tr><td>Redondeo</td><td></td><td></td><td class="recibo-num">${reciboFmt(recibo.redondeo)}</td></tr>`;
    }
    html += `<tr class="recibo-total"><td colspan="3">Sueldo neto</td><td class="recibo-num">${reciboFmt(recibo.neto)}</td></tr>
        </tbody>
    </table>`;
    return html;
}

/**
 * Devuelve el HTML de la sección "Detalle" (cerrada por defecto).
 */
function renderDetalleRecibo(recibo, opciones = {}) {
    if (recibo.bruto <= 0) return '';
    const titulo = opciones.titulo || 'Detalle';
    return `<details class="detalle-recibo"${opciones.abierto ? ' open' : ''}>
        <summary>${titulo}</summary>
        <div class="detalle-recibo-body">${renderTablaRecibo(recibo)}</div>
    </details>`;
}
