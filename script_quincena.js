/**
 * Script para cálculo de quincena por wizard
 */

// =================================================================
// ESTADO DEL WIZARD
// =================================================================

const state = {
    categoria: null,
    mes: null,
    antiguedad: null,
    periodo: null,
    diaInicio: null,
    semanas: [],   // estructura de semanas reales de la quincena
    turnos: [],    // turno elegido para cada semana
    ausencias: null,
    feriados: {},
    plus: 0
};

const TOTAL_STEPS = 8;

// Meses disponibles (igual que calculo_hora.html)
const MESES = [
    { val: 'junio25',      label: 'Jun 25' },
    { val: 'julio25',      label: 'Jul 25' },
    { val: 'agosto25',     label: 'Ago 25' },
    { val: 'septiembre25', label: 'Sep 25' },
    { val: 'octubre25',    label: 'Oct 25' },
    { val: 'noviembre25',  label: 'Nov 25' },
    { val: 'diciembre25',  label: 'Dic 25' },
    { val: 'enero26',      label: 'Ene 26' },
    { val: 'febrero26',    label: 'Feb 26' },
    { val: 'marzo26',      label: 'Mar 26' },
    { val: 'abril26',      label: 'Abr 26' },
    { val: 'mayo26',       label: 'May 26' },
    { val: 'junio26',      label: 'Jun 26' },
    { val: 'julio26',      label: 'Jul 26' },
    { val: 'agosto26',     label: 'Ago 26' },
    { val: 'septiembre26', label: 'Sep 26' },
    { val: 'octubre26',    label: 'Oct 26' },
    { val: 'noviembre26',  label: 'Nov 26' },
    { val: 'diciembre26',  label: 'Dic 26' },
];

const CATEGORIAS = ['A','B','C','D','E','F','G','H'];
const ANTIGUEDADES = [1,3,5,7,9,12,15,18,22,26,30,35,40];

// Detalle de horas por turno y tipo de día
const TURNO_INFO = {
    manana: {
        label: 'Mañana',
        lv:  { normales: 8, nocturnas: 0, sabado100: 0, noc50: 0, noc100: 0 },
        sab: { normales: 7, nocturnas: 0, sabado100: 1, noc50: 0, noc100: 0 },
        dom: null
    },
    tarde: {
        label: 'Tarde',
        lv:  { normales: 7, nocturnas: 1, sabado100: 0, noc50: 0, noc100: 0 },
        sab: { normales: 0, nocturnas: 0, sabado100: 7, noc50: 0, noc100: 1 },
        dom: null
    },
    noche: {
        label: 'Noche',
        lv:  { normales: 0, nocturnas: 7, sabado100: 0, noc50: 1, noc100: 0 },
        sab: null,
        dom: { normales: 0, nocturnas: 6, sabado100: 0, noc50: 0, noc100: 2 },
        // Domingo que cierra la quincena: solo las 2 h al 100% (22 a 24 h) quedan en ella
        domFin: { normales: 0, nocturnas: 0, sabado100: 0, noc50: 0, noc100: 2 },
        // Las 6 h nocturnas del domingo anterior (lunes 0 a 6 h) se pagan en la quincena que empieza el lunes
        domInicio: { normales: 0, nocturnas: 6, sabado100: 0, noc50: 0, noc100: 0 }
    }
};

// =================================================================
// INICIALIZACIÓN
// =================================================================

document.addEventListener('DOMContentLoaded', () => {
    buildStepIndicator();
    buildCategorias();
    buildMeses();
    buildAntiguedades();
    updateStepIndicator(1);
});

function buildStepIndicator() {
    const el = document.getElementById('step-indicator');
    for (let i = 1; i <= TOTAL_STEPS; i++) {
        const dot = document.createElement('div');
        dot.className = 'step-dot';
        dot.id = `dot-${i}`;
        el.appendChild(dot);
    }
}

function updateStepIndicator(current) {
    for (let i = 1; i <= TOTAL_STEPS; i++) {
        const dot = document.getElementById(`dot-${i}`);
        dot.className = 'step-dot' + (i < current ? ' done' : i === current ? ' current' : '');
    }
}

function buildCategorias() {
    const grid = document.getElementById('cat-grid');
    CATEGORIAS.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn';
        btn.dataset.val = c;
        btn.textContent = c;
        btn.onclick = () => selectOpt(btn, 'categoria');
        grid.appendChild(btn);
    });
}

function buildMeses() {
    const grid = document.getElementById('mes-grid');
    MESES.forEach(m => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn';
        btn.dataset.val = m.val;
        btn.textContent = m.label;
        btn.onclick = () => selectOpt(btn, 'mes');
        grid.appendChild(btn);
    });
}

function buildAntiguedades() {
    const grid = document.getElementById('antig-grid');
    ANTIGUEDADES.forEach(a => {
        const btn = document.createElement('button');
        btn.className = 'opt-btn';
        btn.dataset.val = a;
        btn.textContent = a;
        btn.onclick = () => selectOpt(btn, 'antiguedad');
        grid.appendChild(btn);
    });
}

// =================================================================
// SELECCIÓN DE OPCIONES
// =================================================================

function selectOpt(btn, field) {
    const parent = btn.parentElement;
    parent.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');

    if (field === 'dia') {
        state.diaInicio = parseInt(btn.dataset.val);
        checkStep4();
        return;
    }

    state[field] = isNaN(btn.dataset.val) ? btn.dataset.val : parseFloat(btn.dataset.val);

    if (field === 'ausencias') mostrarInfoPresentismo();
    if (field === 'periodo') checkStep4();

    const stepMap = { categoria: 1, mes: 2, antiguedad: 3, ausencias: 6 };
    if (stepMap[field]) {
        document.getElementById(`next-${stepMap[field]}`).disabled = false;
    }
}

function checkStep4() {
    const ok = state.periodo !== null && state.diaInicio !== null;
    document.getElementById('next-4').disabled = !ok;
}

// =================================================================
// SELECCIÓN DE TURNOS (paso 5)
// =================================================================

const NOMBRES_MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

function diasDelMes(mes) {
    const m = /^([a-z]+)(\d{2})$/.exec(mes);
    const idx = NOMBRES_MES.indexOf(m[1]);
    return new Date(2000 + parseInt(m[2]), idx + 1, 0).getDate();
}

function mesSiguiente(mes) {
    const m = /^([a-z]+)(\d{2})$/.exec(mes);
    const idx = NOMBRES_MES.indexOf(m[1]);
    const anio = parseInt(m[2]);
    return idx === 11 ? `${NOMBRES_MES[0]}${anio + 1}` : `${NOMBRES_MES[idx + 1]}${anio}`;
}

/**
 * Divide los días corridos de la quincena en semanas reales (bloques lunes→domingo).
 * Un domingo inicial se une al bloque del lunes siguiente (ahí arranca la semana de noche).
 * Devuelve [{ dows: [díaSemana...], desde, hasta }] con días numerados del mes.
 */
function armarSemanas(diaInicio, periodo, mes) {
    const primerDia = periodo === 'primera' ? 1 : 16;
    const totalDias = periodo === 'primera' ? 15 : diasDelMes(mes) - 15;
    const semanas = [];
    let cur = null;

    for (let i = 0; i < totalDias; i++) {
        const dow = (diaInicio + i) % 7; // 0=Dom, 6=Sáb
        if (cur === null || (dow === 1 && cur.dows.some(d => d !== 0))) {
            cur = { dows: [], desde: primerDia + i, hasta: primerDia + i };
            semanas.push(cur);
        }
        cur.dows.push(dow);
        cur.hasta = primerDia + i;
    }
    return semanas;
}

function construirPasoTurnos() {
    state.semanas = armarSemanas(state.diaInicio, state.periodo, state.mes);
    state.turnos = new Array(state.semanas.length).fill(null);
    state.feriados = {};
    document.getElementById('next-5').disabled = true;
    document.getElementById('turno-detalle').style.display = 'none';

    const cont = document.getElementById('turnos-container');
    cont.innerHTML = '';
    state.semanas.forEach((sem, i) => {
        const titulo = document.createElement('p');
        titulo.style.cssText = `font-weight:600; color:var(--text-primary); margin:${i ? '1rem' : '0'} 0 0.5rem;`;
        titulo.textContent = `Semana ${i + 1} (días ${sem.desde}–${sem.hasta})`;
        cont.appendChild(titulo);

        const grid = document.createElement('div');
        grid.className = 'option-grid cols-3';
        [['manana', '🌅 Mañana'], ['tarde', '🌇 Tarde'], ['noche', '🌙 Noche']].forEach(([val, label]) => {
            const btn = document.createElement('button');
            btn.className = `opt-btn turno-${val}`;
            btn.dataset.val = val;
            btn.textContent = label;
            btn.onclick = () => selectTurno(btn, i);
            grid.appendChild(btn);
        });
        cont.appendChild(grid);
    });
}

function selectTurno(btn, semanaIdx) {
    btn.parentElement.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.turnos[semanaIdx] = btn.dataset.val;
    mostrarDetalleTurnos();
    document.getElementById('next-5').disabled = state.turnos.some(t => !t);
}

// =================================================================
// NAVEGACIÓN
// =================================================================

function goNext(step) {
    if (step === 4) construirPasoTurnos();
    if (step === 6) construirFeriados();
    showStep(step + 1);
}

function goBack(step) {
    showStep(step - 1);
}

function showStep(n) {
    document.querySelectorAll('.step-card').forEach(c => c.classList.remove('active'));
    document.getElementById(`step-${n}`).classList.add('active');
    updateStepIndicator(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function reiniciar() {
    Object.keys(state).forEach(k => state[k] = null);
    state.plus = 0;
    state.semanas = [];
    state.turnos = [];
    state.feriados = {};
    document.getElementById('turnos-container').innerHTML = '';
    document.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('selected'));
    document.getElementById('plus-input').value = '0';
    document.getElementById('turno-detalle').style.display = 'none';
    document.getElementById('presentismo-info').textContent = '';
    document.getElementById('feriados-container').innerHTML = '';
    document.getElementById('feriados-opciones').open = false;
    [1,2,3,4,5,6].forEach(i => {
        const btn = document.getElementById(`next-${i}`);
        if (btn) btn.disabled = true;
    });
    showStep(1);
}

// =================================================================
// DETALLES VISUALES
// =================================================================

function mostrarDetalleTurnos() {
    const el = document.getElementById('turno-detalle');
    const detalles = {
        manana: '🌅 <b>Mañana:</b> Lun–Vie: 8h normales · Sáb: 7h normales + 1h al 100%',
        tarde:  '🌇 <b>Tarde:</b> Lun–Vie: 7h normales + 1h nocturna · Sáb: 7h al 100% + 1h nocturna al 100%',
        noche:  '🌙 <b>Noche:</b> Lun–Vie: 7h nocturnas + 1h nocturna al 50% · Dom: 6h nocturnas + 2h nocturnas al 100%'
    };
    const html = [...new Set(state.turnos.filter(Boolean))]
        .map((t, i) => `<div${i ? ' style="margin-top:0.5rem;"' : ''}>${detalles[t]}</div>`)
        .join('');
    if (html) { el.innerHTML = html; el.style.display = 'block'; }
    else el.style.display = 'none';
}

function mostrarInfoPresentismo() {
    const el = document.getElementById('presentismo-info');
    const ausencias = state.ausencias;
    let pct, texto;
    if (ausencias === 0) {
        pct = 20; texto = '✅ Presentismo completo: 20%';
    } else if (ausencias === 1) {
        pct = 14; texto = '⚠️ 1 ausencia: presentismo reducido al 14%';
    } else if (ausencias === 2) {
        pct = 7; texto = '⚠️ 2 ausencias: presentismo reducido al 7%';
    } else {
        pct = 0; texto = '❌ 3 o más ausencias: sin presentismo (0%)';
    }
    el.innerHTML = `${texto} <b>(se aplica sobre el total de horas)</b>`;
    state._presentismoPct = pct / 100;
}

// =================================================================
// CÁLCULO PRINCIPAL
// =================================================================

/**
 * Cuenta los días trabajados de cada semana según su turno.
 * Mañana/Tarde: semana Lun–Sáb (el domingo no se trabaja).
 * Noche:        semana Dom–Vie (el sábado no se trabaja). El domingo abre la semana
 *               siguiente, por eso se paga según el turno de la semana que sigue.
 *               Si la quincena termina en domingo de noche, solo se pagan las 2 h al 100%
 *               y las 6 h nocturnas pasan a la quincena siguiente; por simetría, si la
 *               quincena empieza un lunes en noche, incluye las 6 h del domingo anterior.
 */
function jornadasDeQuincena(semanas, turnos) {
    const jornadas = [];
    const ultima = semanas.length - 1;

    if (semanas[0].dows[0] === 1 && turnos[0] === 'noche') {
        jornadas.push({ id: 'anterior', semana: 0, turno: 'noche', tipo: 'domInicio', label: 'Domingo anterior (6 h)' });
    }

    semanas.forEach((sem, b) => {
        sem.dows.forEach((dow, idx) => {
            let dest = b;
            let tipo;
            if (dow === 0) {
                const cierraQuincena = b === ultima && idx === sem.dows.length - 1 && idx > 0;
                dest = idx === 0 || turnos[b + 1] === undefined ? b : b + 1;
                if (turnos[dest] !== 'noche') return;
                tipo = cierraQuincena ? 'domFin' : 'dom';
            } else if (dow === 6) {
                if (turnos[b] === 'noche') return;
                tipo = 'sab';
            } else {
                tipo = 'lv';
            }
            const dia = sem.desde + idx;
            const nombres = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const sufijo = tipo === 'domFin' ? ' (2 h)' : '';
            jornadas.push({ id: String(dia), semana: dest, turno: turnos[dest], tipo, label: `${nombres[dow]} ${dia}${sufijo}` });
        });
    });

    return jornadas;
}

function calcularDiasPorSemana(semanas, turnos) {
    const resultado = semanas.map((_, i) => ({ turno: turnos[i], lv: 0, sab: 0, dom: 0, domFin: 0, domInicio: 0 }));
    jornadasDeQuincena(semanas, turnos).forEach(j => resultado[j.semana][j.tipo]++);
    return resultado;
}

function construirFeriados() {
    const cont = document.getElementById('feriados-container');
    const jornadas = jornadasDeQuincena(state.semanas, state.turnos);
    const ids = new Set(jornadas.map(j => j.id));
    Object.keys(state.feriados).forEach(id => {
        if (!ids.has(id)) delete state.feriados[id];
    });
    cont.innerHTML = '';

    jornadas.forEach(j => {
        const fila = document.createElement('div');
        fila.className = 'feriado-fila';
        const label = document.createElement('label');
        label.htmlFor = `feriado-${j.id}`;
        label.textContent = j.label;
        const select = document.createElement('select');
        select.id = label.htmlFor;
        [['', 'No es feriado'], ['no-trabajado', 'Feriado no trabajado'], ['trabajado', 'Feriado trabajado']].forEach(([valor, texto]) => {
            const option = document.createElement('option');
            option.value = valor;
            option.textContent = texto;
            select.appendChild(option);
        });
        select.value = state.feriados[j.id] || '';
        select.onchange = () => {
            if (select.value) state.feriados[j.id] = select.value;
            else delete state.feriados[j.id];
        };
        fila.appendChild(label);
        fila.appendChild(select);
        cont.appendChild(fila);
    });
}

function aplicarFeriados(horasSemanas, jornadas, feriados) {
    jornadas.forEach(j => {
        const estado = feriados[j.id];
        if (!estado) return;
        const jornada = TURNO_INFO[j.turno][j.tipo];
        const horas = horasSemanas[j.semana];
        const total = jornada.normales + jornada.nocturnas + jornada.sabado100 + jornada.noc50 + jornada.noc100;
        if (estado === 'no-trabajado') {
            ['normales', 'nocturnas', 'sabado100', 'noc50', 'noc100'].forEach(tipo => {
                horas[tipo] -= jornada[tipo];
            });
        }
        horas.feriado += total;
    });
}

/**
 * Suma las horas de cada tipo que genera una semana según su turno.
 */
function horasDeSemana(s) {
    const t = TURNO_INFO[s.turno];
    const h = horasReciboVacias();
    const agregar = (tipo, dias) => {
        if (!tipo || !dias) return;
        h.normales += tipo.normales * dias;
        h.nocturnas += tipo.nocturnas * dias;
        h.sabado100 += tipo.sabado100 * dias;
        h.noc50 += tipo.noc50 * dias;
        h.noc100 += tipo.noc100 * dias;
    };
    agregar(t.lv, s.lv);
    agregar(t.sab, s.sab);
    agregar(t.dom, s.dom);
    agregar(t.domFin, s.domFin);
    agregar(t.domInicio, s.domInicio);
    return h;
}

function calcularQuincena() {
    state.plus = parseFloat(document.getElementById('plus-input').value) || 0;

    const { categoria, mes, antiguedad, periodo, turnos, _presentismoPct } = state;
    const valorHora = SALARY_TABLES.hourly[categoria]?.[mes] || 0;
    const valorAntig = SALARY_TABLES.seniority[antiguedad]?.[mes] || 0;

    if (valorHora === 0) {
        document.getElementById('resultado-content').innerHTML =
            '<p style="color:var(--danger-color);text-align:center;">No se encontró valor hora para la categoría y mes seleccionados.</p>';
        showStep(8);
        return;
    }

    const semanas = calcularDiasPorSemana(state.semanas, turnos);
    const horasSemanas = semanas.map(horasDeSemana);
    aplicarFeriados(horasSemanas, jornadasDeQuincena(state.semanas, turnos), state.feriados);
    const horasTotales = horasReciboVacias();
    horasSemanas.forEach(h => Object.keys(h).forEach(k => { horasTotales[k] += h[k]; }));

    const pct = _presentismoPct ?? 0.20;
    const recibo = calcularRecibo({
        valorHora, valorAntiguedad: valorAntig, horas: horasTotales,
        adicionalPct: state.plus, presentismoPct: pct
    });
    const montosSemana = horasSemanas.map(h =>
        calcularRecibo({ valorHora, valorAntiguedad: valorAntig, horas: { ...h, feriado: 0 } }).subtotal);

    const montoPlus = recibo.porClave.adicional.monto;
    const totalSinPresentismo = recibo.subtotal;
    const montoPresentismo = recibo.presentismo;
    const montoACuenta = recibo.aCuenta;
    const totalSinRetenciones = recibo.bruto;
    const totalACobrar = recibo.neto;

    // La suma no remunerativa de un mes se cobra con la 2ª quincena del mes anterior,
    // por eso la 1ª quincena nunca la incluye y la 2ª trae la del mes siguiente.
    const mesBono = mesSiguiente(mes);
    const bono = periodo === 'segunda' ? (SALARY_TABLES.nonRemunerative[mesBono] || 0) : 0;
    const bonoDiferido = periodo === 'segunda' ? (SALARY_TABLES.deferredNonRemunerative[mesBono] || 0) : 0;

    // =============================================================
    // RENDER
    // =============================================================
    const fmt = n => n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const periodoLabel = periodo === 'primera' ? '1 al 15' : '16 en adelante';
    const turnoLabel = [...new Set(turnos)].map(t => TURNO_INFO[t].label).join(' / ');

    const diasLabel = d => [d.lv && `${d.lv} LV`, d.sab && `${d.sab} Sáb`, d.dom && `${d.dom} Dom`, d.domFin && 'Dom (solo 2 h al 100%)', d.domInicio && 'Dom anterior (6 h nocturnas)'].filter(Boolean).join(', ') || 'sin días trabajados';

    let html = `
    <div class="resultado-container">
        <div class="resultado-header">
            <div style="font-size:0.95rem; opacity:0.85;">Total sin retenciones</div>
            <div class="monto-total">$${fmt(totalSinRetenciones)}</div>
            <div class="monto-cobrar">Total a cobrar (−20%): <b>$${fmt(totalACobrar)}</b></div>
            <div class="quincena-badge">${periodoLabel} · ${turnoLabel} · Cat. ${categoria}</div>
        </div>

        <div class="resumen-config">
            <span><strong>Categoría:</strong> ${categoria}</span>
            <span><strong>Mes:</strong> ${mes}</span>
            <span><strong>Antigüedad:</strong> ${antiguedad} años</span>
            <span><strong>Valor hora:</strong> $${fmt(valorHora)}</span>
            <span><strong>Valor antigüedad/h:</strong> $${fmt(valorAntig)}</span>
        </div>

        <div class="desglose-lista">`;

    semanas.forEach((s, i) => {
        html += `<div class="desglose-row">
        <span class="label">Semana ${i + 1} (días ${state.semanas[i].desde}–${state.semanas[i].hasta}) — Turno ${TURNO_INFO[s.turno].label} (previstos: ${diasLabel(s)})</span>
        <span class="valor">$${fmt(montosSemana[i])}</span>
    </div>`;
    });

    if (horasTotales.feriado > 0) {
        html += `<div class="desglose-row">
            <span class="label">Feriados (${horasTotales.feriado} h)</span>
            <span class="valor">$${fmt(recibo.porClave.feriados.monto)}</span>
        </div>`;
    }

    if (montoPlus > 0) {
        html += `<div class="desglose-row">
            <span class="label">Plus sobre básico (${state.plus}%)</span>
            <span class="valor">$${fmt(montoPlus)}</span>
        </div>`;
    }

    html += `<div class="desglose-row total-row">
        <span class="label">Subtotal (sin presentismo)</span>
        <span class="valor">$${fmt(totalSinPresentismo)}</span>
    </div>`;

    html += `<div class="desglose-row presentismo-row">
        <span class="label">Presentismo (${(pct * 100).toFixed(0)}%)</span>
        <span class="valor">$${fmt(montoPresentismo)}</span>
    </div>`;

    html += `<div class="desglose-row">
        <span class="label">A cta. futuros aumentos (${RECIBO_CONFIG.A_CUENTA_PCT}% del presentismo)</span>
        <span class="valor">$${fmt(montoACuenta)}</span>
    </div>`;

    html += `<div class="desglose-row total-row" style="font-size:1.1rem;">
        <span class="label"><b>Total sin retenciones</b></span>
        <span class="valor"><b>$${fmt(totalSinRetenciones)}</b></span>
    </div>`;

    html += `<div class="desglose-row total-row">
        <span class="label">Total a cobrar (−20%)</span>
        <span class="valor">$${fmt(totalACobrar)}</span>
    </div>`;

    if (bono > 0) {
        html += `<div class="desglose-row bono-row">
            <span class="label">Suma no remunerativa de ${mesBono} (se cobra con esta quincena)</span>
            <span class="valor">$${bono.toLocaleString('es-AR')}</span>
        </div>`;
        html += `<div class="desglose-row bono-row">
            <span class="label">Total con suma no remunerativa</span>
            <span class="valor">$${fmt(totalACobrar + bono)}</span>
        </div>`;
    }

    if (bonoDiferido > 0) {
        html += `<div class="desglose-row bono-row">
            <span class="label">Suma no remunerativa diferida (enero 2027)</span>
            <span class="valor">$${bonoDiferido.toLocaleString('es-AR')}</span>
        </div>`;
    }

    html += `</div>${renderDetalleRecibo(recibo)}</div>`;

    document.getElementById('resultado-content').innerHTML = html;
    showStep(8);
}
