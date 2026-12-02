/**
 * =================================================================
 * SCRIPT PARA CÁLCULO POR HORAS
 * =================================================================
 * 
 * Este archivo maneja toda la lógica específica para el cálculo
 * de salarios por horas trabajadas.
 * 
 * Funcionalidades principales:
 * - Selección de categoría y mes
 * - Cálculo automático de valor hora
 * - Entrada manual de valor hora
 * - Cálculo de antigüedad
 * - Cálculo de diferentes tipos de horas (normales, nocturnas, extras, etc.)
 * - Cálculo de presentismo
 * - Actualización automática de resultados
 */

// =================================================================
// VARIABLES GLOBALES
// =================================================================

// Control de modo manual de valor hora
let usandoValorManual = false;

// Elementos del DOM
const valorHoraManualInput = document.getElementById('valor-hora-manual');
const usarValorManualBtn = document.getElementById('usar-valor-manual');
const cancelarValorManualBtn = document.getElementById('cancelar-valor-manual');
const valorHoraMostrar = document.getElementById('valor-hora-mostrar');
const msgValorManual = document.getElementById('msg-valor-manual');

// =================================================================
// TABLA DE VALORES SALARIALES
// =================================================================

/**
 * Tabla de valores hora por categoría y mes
 * Actualizada según convenio vigente
 */
const valoresHoraCat = SALARY_TABLES.hourly;
const valoresAntiguedad = SALARY_TABLES.seniority;

// =================================================================
// FUNCIONES DE VALOR HORA
// =================================================================

/**
 * Obtiene el valor hora según el modo (automático o manual)
 * @returns {number} Valor hora calculado
 */
function obtenerValorHora() {
    if (usandoValorManual && valorHoraManualInput.value && parseFloat(valorHoraManualInput.value) > 0) {
        return parseFloat(valorHoraManualInput.value);
    }

    // Modo automático
    const mes = document.getElementById('mes').value;
    const categoria = document.getElementById('categoria').value;
    
    if (!mes || !categoria) return 0;
    
    if (valoresHoraCat[categoria] && valoresHoraCat[categoria][mes]) {
        return valoresHoraCat[categoria][mes];
    }
    
    return 0;
}

/**
 * Actualiza la visualización del valor hora
 */
function actualizarValorHoraMostrar() {
    const valor = obtenerValorHora();
    valorHoraMostrar.textContent = valor > 0 ? 
        `$${valor.toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2})}` : 
        '$0';
    valorHoraMostrar.dataset.valor = valor;
    
    // Agregar animación visual
    valorHoraMostrar.classList.remove('animated-flash');
    void valorHoraMostrar.offsetWidth; // Forzar reflow
    valorHoraMostrar.classList.add('animated-flash');
}



/**
 * Muestra mensaje visual cuando se activa el valor hora manual
 */
function mostrarMensajeValorManual() {
    if (!msgValorManual) return;
    
    msgValorManual.textContent = 'Usando valor hora manual';
    msgValorManual.style.display = 'block';
    msgValorManual.style.background = '#1976d2';
    msgValorManual.style.color = '#fff';
    msgValorManual.style.padding = '4px 16px';
    msgValorManual.style.borderRadius = '8px';
    msgValorManual.style.fontSize = '0.98em';
    msgValorManual.style.margin = '8px auto 0 auto';
    msgValorManual.style.maxWidth = '220px';
    msgValorManual.style.boxShadow = '0 2px 12px #1976d288';
    msgValorManual.style.opacity = '1';
    
    // Animación del input
    valorHoraManualInput.style.background = '#e3f2fd';
    valorHoraManualInput.style.transition = 'background 0.5s';
    
    // Ocultar mensaje después de 2 segundos
    setTimeout(() => {
        msgValorManual.style.opacity = '0';
        setTimeout(() => {
            msgValorManual.style.display = 'none';
        }, 300);
        valorHoraManualInput.style.background = '';
    }, 2000);
}

// =================================================================
// FUNCIONES DE CÁLCULO
// =================================================================

/**
 * Obtiene el valor de antigüedad desde la tabla según años y mes
 * @param {number} anos - Años de antigüedad
 * @param {string} mes - Mes para obtener el valor correspondiente
 * @returns {number} Valor de antigüedad según mes
 */
function obtenerValorAntiguedad(anos, mes = null) {
    if (!mes) {
        // Si no se proporciona mes, usar el mes seleccionado
        mes = document.getElementById('mes').value;
    }
    return valoresAntiguedad[anos] ? (valoresAntiguedad[anos][mes] || 0) : 0;
}

/**
 * Obtiene todos los valores de entrada de una vez
 * @returns {Object} Objeto con todos los valores de entrada
 */
function obtenerValoresEntrada() {
    return {
        valorHora: obtenerValorHora(),
        horasNormales: parseFloat(document.getElementById('horas-normales').value) || 0,
        horasSabado: parseFloat(document.getElementById('horas-sabado').value) || 0,
        horasNocturnas: parseFloat(document.getElementById('horas-nocturnas').value) || 0,
        horas50: parseFloat(document.getElementById('horas-50').value) || 0,
        horasNocturnas50: parseFloat(document.getElementById('horas-nocturnas-50').value) || 0,
        horasNocturnas100: parseFloat(document.getElementById('horas-nocturnas-100').value) || 0,
        horasFeriado: parseFloat(document.getElementById('horas-feriado').value) || 0,
        presentismo: parseFloat(document.getElementById('presentismo').value) || 0,
        adicionalPorcentaje: parseFloat(document.getElementById('adicional-basico').value) || 0,
        antiguedadAnios: parseFloat(document.getElementById('antiguedad').value) || 0
    };
}



/**
 * Activa o desactiva el modo manual de valor hora
 * @param {boolean} activar - True para activar modo manual
 */
function setModoManual(activar) {
    usandoValorManual = activar;
    
    // Solo deshabilitar categoría y mes, NO antigüedad
    document.querySelectorAll('.categoria-btn, .mes-btn').forEach(btn => {
        btn.disabled = activar;
        if (activar) {
            btn.classList.add('disabled');
            btn.classList.remove('active');
        } else {
            btn.classList.remove('disabled');
        }
    });
    
    // Configurar input manual y botones
    valorHoraManualInput.disabled = false;
    usarValorManualBtn.disabled = !(valorHoraManualInput.value && parseFloat(valorHoraManualInput.value) > 0);
    
    // Mostrar/ocultar botón cancelar
    if (cancelarValorManualBtn) {
        cancelarValorManualBtn.style.display = activar ? 'inline-block' : 'none';
    }
    
    if (!activar) {
        valorHoraManualInput.value = '';
    }
    actualizarBonoLabel();
    
    actualizarValorHoraMostrar();
    calcularTotal();
}

/**
 * Función principal de cálculo de total
 * Calcula el salario total basado en todos los parámetros ingresados
 */
function calcularTotal() {
    // Obtener todos los valores de entrada
    const datos = obtenerValoresEntrada();

    // Validar que hay valor hora
    if (datos.valorHora <= 0) {
        document.getElementById('resultado-hora').innerHTML = 'Selecciona categoría y mes, o ingresa un valor hora manual';
        document.getElementById('desglose-hora').innerHTML = '';
        return;
    }

    // Variables para el cálculo
    const desglose = [];
    const mesSeleccionado = document.getElementById('mes').value;
    const valorAntiguedad = obtenerValorAntiguedad(datos.antiguedadAnios, mesSeleccionado);

    const recibo = calcularRecibo({
        valorHora: datos.valorHora,
        valorAntiguedad: valorAntiguedad,
        adicionalPct: datos.adicionalPorcentaje,
        presentismoPct: datos.presentismo,
        horas: {
            normales: datos.horasNormales,
            nocturnas: datos.horasNocturnas,
            sabado100: datos.horasSabado,
            noc50: datos.horasNocturnas50,
            noc100: datos.horasNocturnas100,
            feriado: datos.horasFeriado,
            extras50: datos.horas50
        }
    });
    const c = recibo.porClave;
    const aprox = '<span class="aprox-icon" title="Valor aproximado">~</span>';
    const item = (texto, monto, clase = '', sep = ' = ') =>
        desglose.push(`<div class="desglose-item${clase}">${texto}${sep}<b>$${formatearNumero(monto)}</b></div>`);

    if (c.basico.monto > 0) item(`Normales: ${datos.horasNormales}h × $${formatearNumero(datos.valorHora)}`, c.basico.monto);
    if (c.nocturno.monto > 0) item(`Nocturnas: ${datos.horasNocturnas}h × $${formatearNumero(datos.valorHora * 1.3)}`, c.nocturno.monto);
    if (c.antiguedad.monto > 0) item(`Antigüedad: ${c.antiguedad.unidad}h × $${formatearNumero(valorAntiguedad)}`, c.antiguedad.monto);
    if (c.adicional.monto > 0) item(`Adicional sobre básico (${datos.adicionalPorcentaje}%) ${aprox}`, c.adicional.monto, '', ': ');
    if (c.sabado100.monto > 0) item(`Horas 100% (sábado): ${datos.horasSabado}h × [($${formatearNumero(datos.valorHora + valorAntiguedad)} + 20%) × 2]`, c.sabado100.monto);
    if (c.noc50.monto > 0) item(`Nocturnas 50% ${aprox}: ${datos.horasNocturnas50}h × [Base + 20.45% + 50%]`, c.noc50.monto);
    if (c.noc100.monto > 0) item(`Nocturnas 100% ${aprox}: ${datos.horasNocturnas100}h × [Base + 20.45% + 100%]`, c.noc100.monto);
    if (c.feriados.monto > 0) item(`Horas Feriado: ${datos.horasFeriado}h × $${formatearNumero((datos.valorHora + valorAntiguedad) * 1.2)}`, c.feriados.monto);
    if (c.extras50.monto > 0) item(`Horas 50%: ${datos.horas50}h × $${formatearNumero(datos.valorHora)} × 1.5`, c.extras50.monto);
    if (c.presentismo.monto > 0) item(`Presentismo (${(datos.presentismo * 100).toFixed(0)}%)`, c.presentismo.monto, ' presentismo-item', ': ');
    if (c.aCuenta.monto > 0) item(`A cta. futuros aumentos (${RECIBO_CONFIG.A_CUENTA_PCT}% del presentismo)`, c.aCuenta.monto, '', ': ');

    const total = recibo.bruto;
    const totalACobrar = recibo.neto;
    
    // Obtener valor del bono
    const mesBono = document.getElementById('mes').value;
    const bonoSeleccionado = document.getElementById('bono').value === '1';
    const bono = bonoSeleccionado ? (SALARY_TABLES.nonRemunerative[mesBono] || 0) : 0;
    const bonoDiferido = bonoSeleccionado ? (SALARY_TABLES.deferredNonRemunerative[mesBono] || 0) : 0;
    const totalConBono = totalACobrar + bono;
    
    // Mostrar resultados
    const contenedorDesglose = document.getElementById('desglose-hora');
    const detalleAbierto = detalleReciboAbierto(contenedorDesglose);
    contenedorDesglose.innerHTML = desglose.join('') + renderDetalleRecibo(recibo, { abierto: detalleAbierto });
    
    let resultadoHTML = `
        Total sin retenciones: <b>$${total.toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2})}</b><br>
        Total a cobrar: <b>$${totalACobrar.toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2})}</b>
    `;
    
    if (bono > 0) {
        resultadoHTML += `<br>Suma no remunerativa: <b>$${bono.toLocaleString('es-AR')}</b>`;
        resultadoHTML += `<br>Total con suma no remunerativa: <b>$${totalConBono.toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2})}</b>`;
    }
    if (bonoDiferido > 0) {
        resultadoHTML += `<br>Suma no remunerativa diferida a enero 2027: <b>$${bonoDiferido.toLocaleString('es-AR')}</b>`;
    }
    
    document.getElementById('resultado-hora').innerHTML = resultadoHTML;
}

// =================================================================
// FUNCIONES DE INTERFAZ
// =================================================================

/**
 * Configura los event listeners para los botones de selección
 */
function configurarEventListeners() {
    // Función genérica para manejar botones de selección
    const configurarBotones = (selector, inputId, callback = null) => {
        const botones = document.querySelectorAll(selector);
        botones.forEach(btn => {
            btn.addEventListener('click', function() {
                if (usandoValorManual && (selector.includes('categoria') || selector.includes('mes'))) {
                    setModoManual(false);
                }
                
                const input = document.getElementById(inputId);
                if (btn.classList.contains('active')) {
                    btn.classList.remove('active');
                    input.value = '';
                } else {
                    botones.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    input.value = btn.getAttribute('data-value');
                }
                
                actualizarValorHoraMostrar();
                if (callback) callback();
                calcularTotal();
                saveConfiguration();
            });
        });
    };

    // Configurar todos los tipos de botones
    configurarBotones('.categoria-btn', 'categoria');
    configurarBotones('.mes-btn', 'mes', () => {
        actualizarBonoLabel();
        mostrarTablaAntiguedad();
    });
    configurarBotones('.antiguedad-btn', 'antiguedad', mostrarMontoAntiguedad);
    configurarBotones('.presentismo-btn', 'presentismo');
    configurarBotones('.bono-btn', 'bono');



    // Valor hora manual
    if (usarValorManualBtn && valorHoraManualInput) {
        usarValorManualBtn.addEventListener('click', () => {
            if (valorHoraManualInput.value && parseFloat(valorHoraManualInput.value) > 0) {
                setModoManual(true);
                mostrarMensajeValorManual();
            } else {
                valorHoraManualInput.focus();
                valorHoraManualInput.style.background = '#ffe0e0';
                setTimeout(() => valorHoraManualInput.style.background = '#fff', 800);
            }
        });

        valorHoraManualInput.addEventListener('input', () => {
            usarValorManualBtn.disabled = !(valorHoraManualInput.value && parseFloat(valorHoraManualInput.value) > 0);
            if (usandoValorManual) {
                actualizarValorHoraMostrar();
                calcularTotal();
            }
        });
    }
    
    // Botón cancelar valor manual
    if (cancelarValorManualBtn) {
        cancelarValorManualBtn.addEventListener('click', () => {
            setModoManual(false);
        });
    }

    // Inputs numéricos - recalcular automáticamente
    const inputsNumericos = [
        'horas-normales', 'horas-sabado', 'horas-nocturnas',
        'horas-50', 'horas-nocturnas-50', 'horas-nocturnas-100', 
        'horas-feriado', 'adicional-basico'
    ];
    
    inputsNumericos.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                calcularTotal();
                saveConfiguration();
            });
        }
    });
}

/**
 * Muestra la tabla de valores de antigüedad
 */
function mostrarTablaAntiguedad() {
    const container = document.getElementById('tabla-antiguedad');
    
    if (!container) return;
    
    const mesSeleccionado = document.getElementById('mes').value;
    const mesLabel = document.querySelector('.mes-btn.active')?.textContent || 'seleccionado';
    let html = `<table style="width:100%;border-collapse:collapse;background:#fff;border-radius:8px;box-shadow:0 1px 6px #1976d222;margin-top:8px;">`;
    html += `<tr style="background:#e3eaf3;color:#1976d2;font-weight:bold;"><td style="padding:6px 8px;">Años</td><td style="padding:6px 8px;">Valor hora antigüedad (${mesLabel})</td></tr>`;
    Object.keys(valoresAntiguedad).forEach(anos => {
        const valor = valoresAntiguedad[anos][mesSeleccionado] || 0;
        html += `<tr><td style='padding:4px 8px;text-align:center;'>${anos}</td><td style='padding:4px 8px;text-align:center;'>$${valor}</td></tr>`;
    });
    
    html += '</table>';
    container.innerHTML = html;
}

/**
 * Muestra el monto de antigüedad calculado
 */
function mostrarMontoAntiguedad() {
    const antig = parseFloat(document.getElementById('antiguedad').value) || 0;
    const mesSeleccionado = document.getElementById('mes').value;
    const valorAntiguedad = obtenerValorAntiguedad(antig, mesSeleccionado);
    
    const container = document.getElementById('tabla-antiguedad');
    if (container && mesSeleccionado) {
        container.innerHTML = `<div style='font-size:1.15em;color:#1976d2;font-weight:500;text-align:center;padding:8px;background:#f8f9fa;border-radius:8px;margin-top:8px;'>Valor Antigüedad por Hora (${mesSeleccionado}): <span style='color:#1976d2;font-weight:bold;'>$${valorAntiguedad.toFixed(2)}</span><br><small style='color:#666;'>Se multiplica por total de horas normales + nocturnas</small></div>`;
    }
}

// =================================================================
// INICIALIZACIÓN
// =================================================================

/**
 * Inicializa la aplicación cuando se carga el DOM
 */
function inicializar() {
    // Cargar configuración guardada
    loadSavedConfiguration();
    
    // Configurar event listeners
    configurarEventListeners();
    
    // Configurar estado inicial si no hay guardado
    if (!localStorage.getItem('salaryCalcConfig')) {
        document.getElementById('categoria').value = '';
        document.getElementById('mes').value = '';
    }
    
    // Activar primer botón de antigüedad por defecto
    const primerAntiguedadBtn = document.querySelector('.antiguedad-btn');
    if (primerAntiguedadBtn) {
        primerAntiguedadBtn.classList.add('active');
        document.getElementById('antiguedad').value = primerAntiguedadBtn.dataset.value;
    }
    
    // Activar primer botón de presentismo por defecto
    const primerPresentismoBtn = document.querySelector('.presentismo-btn');
    if (primerPresentismoBtn) {
        primerPresentismoBtn.classList.add('active');
    }
    
    // Activar primer botón de bono por defecto
    const primerBonoBtn = document.querySelector('.bono-btn');
    if (primerBonoBtn) {
        primerBonoBtn.classList.add('active');
    }
    actualizarBonoLabel();
    
    // Configurar modo inicial
    setModoManual(false);
    actualizarValorHoraMostrar();
    calcularTotal();
    
    // Configurar tooltips como modales
    document.querySelectorAll('.tooltip-trigger').forEach(trigger => {
        const tooltip = trigger.querySelector('.tooltip');
        
        if (tooltip) {
            trigger.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                mostrarModal(tooltip.innerHTML);
            });
        }
    });
    
    console.log('Script de cálculo por horas inicializado correctamente');
}

// Guardar configuración en localStorage
function saveConfiguration() {
    const config = {
        categoria: document.getElementById('categoria').value,
        mes: document.getElementById('mes').value,
        antiguedad: document.getElementById('antiguedad').value,
        adicionalBasico: document.getElementById('adicional-basico').value,
        presentismo: document.getElementById('presentismo').value,
        bono: document.getElementById('bono').value
    };
    localStorage.setItem('salaryCalcConfig', JSON.stringify(config));
}

function actualizarBonoLabel() {
    const bonoBtn = document.querySelector('.bono-btn[data-value="1"]');
    const mes = document.getElementById('mes').value;
    if (!bonoBtn) return;
    const valor = SALARY_TABLES.nonRemunerative[mes];
    bonoBtn.textContent = valor ? `Sí ($${valor.toLocaleString('es-AR')})` : 'Sí (sin valor publicado)';
}

// Cargar configuración guardada
function loadSavedConfiguration() {
    const saved = localStorage.getItem('salaryCalcConfig');
    if (saved) {
        const config = JSON.parse(saved);
        
        // Restaurar categoría
        if (config.categoria) {
            document.getElementById('categoria').value = config.categoria;
            document.querySelector(`.categoria-btn[data-value="${config.categoria}"]`)?.classList.add('active');
        }
        
        // Restaurar mes
        if (config.mes) {
            document.getElementById('mes').value = config.mes;
            document.querySelector(`.mes-btn[data-value="${config.mes}"]`)?.classList.add('active');
        }
        
        // Restaurar antigüedad
        if (config.antiguedad) {
            document.getElementById('antiguedad').value = config.antiguedad;
            document.querySelector(`.antiguedad-btn[data-value="${config.antiguedad}"]`)?.classList.add('active');
        }
        
        // Restaurar adicional básico
        if (config.adicionalBasico) {
            document.getElementById('adicional-basico').value = config.adicionalBasico;
        }
        
        // Restaurar presentismo
        if (config.presentismo) {
            document.getElementById('presentismo').value = config.presentismo;
            document.querySelector(`.presentismo-btn[data-value="${config.presentismo}"]`)?.classList.add('active');
        }
        
        // Restaurar bono
        const bonoActivo = parseFloat(config.bono) > 0;
        document.getElementById('bono').value = bonoActivo ? '1' : '0';
        document.querySelector(`.bono-btn[data-value="${bonoActivo ? '1' : '0'}"]`)?.classList.add('active');
        
        actualizarValorHoraMostrar();
        actualizarBonoLabel();
        mostrarTablaAntiguedad();
        mostrarMontoAntiguedad();
        calcularTotal();
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    inicializar();
    loadFromURL();
});

// Cargar datos desde URL (p.ej. precarga de parámetros)
function loadFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    
    if (urlParams.has('categoria')) {
        const categoria = urlParams.get('categoria');
        document.getElementById('categoria').value = categoria;
        document.querySelector(`[data-value="${categoria}"]`)?.classList.add('active');
    }
    
    if (urlParams.has('valorHora')) {
        const valorHora = urlParams.get('valorHora');
        valorHoraManualInput.value = valorHora;
        setModoManual(true);
    }
    
    if (urlParams.has('antiguedad')) {
        const antiguedad = urlParams.get('antiguedad');
        document.getElementById('antiguedad').value = antiguedad;
        document.querySelector(`[data-value="${antiguedad}"]`)?.classList.add('active');
    }
    
    if (urlParams.has('adicional')) {
        const adicional = urlParams.get('adicional');
        document.getElementById('adicional-basico').value = adicional;
    }
    
    // Actualizar cálculos si se cargaron datos
    if (urlParams.size > 0) {
        actualizarValorHoraMostrar();
        mostrarTablaAntiguedad();
        mostrarMontoAntiguedad();
        calcularTotal();
        showNotification('Datos cargados desde la URL', 'success');
    }
}

// Variable para rastrear posición del cursor
let mousePos = { x: 0, y: 0 };
document.addEventListener('mousemove', (e) => {
    mousePos.x = e.clientX;
    mousePos.y = e.clientY;
});

// Función para mostrar notificaciones
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    const colors = {
        success: '#4caf50',
        error: '#f44336',
        info: '#2196f3'
    };
    
    // Posicionar cerca del cursor
    let left = mousePos.x + 15;
    let top = mousePos.y - 10;
    
    if (left + 300 > window.innerWidth) left = mousePos.x - 315;
    if (top < 0) top = mousePos.y + 20;
    
    notification.style.cssText = `
        position: fixed; left: ${left}px; top: ${top}px; z-index: 10000;
        background: ${colors[type]}; color: white; padding: 12px 20px;
        border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        font-weight: 500; max-width: 300px; pointer-events: none;
        opacity: 0; transform: scale(0.8); transition: all 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'scale(1)';
    }, 10);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'scale(0.8)';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// =================================================================
// FUNCIONES DE UTILIDAD
// =================================================================

/**
 * Formatea un número como moneda argentina
 * @param {number} amount - Cantidad a formatear
 * @returns {string} Cantidad formateada
 */
function formatearMoneda(amount) {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/**
 * Valida que un valor sea un número positivo
 * @param {any} value - Valor a validar
 * @returns {boolean} True si es válido
 */
function esNumeroPositivo(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0;
}

/**
 * Formatea un número para mostrar con separadores de miles
 * @param {number} numero - Número a formatear
 * @returns {string} Número formateado
 */
function formatearNumero(numero) {
    return numero.toLocaleString('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

/**
 * Muestra un modal centrado con el contenido especificado
 * @param {string} contenido - HTML del contenido a mostrar
 */
function mostrarModal(contenido) {
    // Crear overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 100000;
        display: flex;
        justify-content: center;
        align-items: center;
    `;
    
    // Crear modal
    const modal = document.createElement('div');
    modal.style.cssText = `
        background: #fffde7;
        border: 2px solid #ffe082;
        border-radius: 12px;
        padding: 20px;
        max-width: 400px;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        position: relative;
    `;
    
    // Botón cerrar
    const btnCerrar = document.createElement('button');
    btnCerrar.innerHTML = '×';
    btnCerrar.style.cssText = `
        position: absolute;
        top: 10px;
        right: 15px;
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #666;
    `;
    
    // Agregar contenido
    modal.innerHTML = contenido;
    modal.appendChild(btnCerrar);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Cerrar modal
    const cerrarModal = () => {
        document.body.removeChild(overlay);
    };
    
    btnCerrar.addEventListener('click', cerrarModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) cerrarModal();
    });
    
    // Cerrar con ESC
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            cerrarModal();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);
}
