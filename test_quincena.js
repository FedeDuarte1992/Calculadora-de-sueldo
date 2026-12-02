const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = { document: { addEventListener() {} } };
vm.createContext(context);
['recibo.js', 'script_quincena.js'].forEach(file => {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
});

function calcularJornadas(diaInicio, periodo, mes, turnos, feriados) {
    context.entrada = { diaInicio, periodo, mes, turnos, feriados };
    return JSON.parse(JSON.stringify(vm.runInContext(`(() => {
        const semanas = armarSemanas(entrada.diaInicio, entrada.periodo, entrada.mes);
        const jornadas = jornadasDeQuincena(semanas, entrada.turnos);
        const horas = calcularDiasPorSemana(semanas, entrada.turnos).map(horasDeSemana);
        aplicarFeriados(horas, jornadas, entrada.feriados);
        return { jornadas, horas, recibo: calcularRecibo({
            valorHora: 1000, valorAntiguedad: 0,
            horas: horas.reduce((total, semana) => {
                Object.keys(total).forEach(k => total[k] += semana[k]);
                return total;
            }, horasReciboVacias()), presentismoPct: 0.20
        }) };
    })()`, context)));
}

// Primera quincena que comienza jueves; el lunes 5 es un día de mañana.
const sinFeriado = calcularJornadas(4, 'primera', 'octubre26', ['manana', 'manana', 'manana'], {});
const noTrabajado = calcularJornadas(4, 'primera', 'octubre26', ['manana', 'manana', 'manana'], { 5: 'no-trabajado' });
const trabajado = calcularJornadas(4, 'primera', 'octubre26', ['manana', 'manana', 'manana'], { 5: 'trabajado' });
assert.equal(noTrabajado.horas[1].normales, sinFeriado.horas[1].normales - 8);
assert.equal(noTrabajado.horas[1].feriado, 8);
assert.equal(trabajado.horas[1].normales, sinFeriado.horas[1].normales);
assert.equal(trabajado.horas[1].feriado, 8);
assert.equal(noTrabajado.recibo.porClave.feriados.monto, 9600);
assert.equal(trabajado.recibo.bruto - sinFeriado.recibo.bruto, 12096);

// Sábado de tarde: se reemplazan tanto las 7 h al 100 % como la hora nocturna.
const tardeNormal = calcularJornadas(4, 'primera', 'octubre26', ['tarde', 'tarde', 'tarde'], {});
const tardeFeriado = calcularJornadas(4, 'primera', 'octubre26', ['tarde', 'tarde', 'tarde'], { 3: 'no-trabajado' });
assert.equal(tardeFeriado.horas[0].sabado100, tardeNormal.horas[0].sabado100 - 7);
assert.equal(tardeFeriado.horas[0].noc100, tardeNormal.horas[0].noc100 - 1);
assert.equal(tardeFeriado.horas[0].feriado, 8);

// Domingo nocturno de cierre y domingo anterior a una quincena iniciada en lunes.
const cierre = calcularJornadas(0, 'primera', 'noviembre26', ['noche', 'noche'], { 15: 'no-trabajado' });
const cierreNormal = calcularJornadas(0, 'primera', 'noviembre26', ['noche', 'noche'], {});
assert.equal(cierre.horas[1].feriado, 2);
assert.equal(cierre.horas[1].noc100, cierreNormal.horas[1].noc100 - 2);
const siguiente = calcularJornadas(1, 'segunda', 'noviembre26', ['noche', 'noche', 'noche'], { anterior: 'no-trabajado' });
const siguienteNormal = calcularJornadas(1, 'segunda', 'noviembre26', ['noche', 'noche', 'noche'], {});
assert.equal(siguiente.horas[0].feriado, 6);
assert.equal(siguiente.horas[0].nocturnas, siguienteNormal.horas[0].nocturnas - 6);
const cierreTrabajado = calcularJornadas(0, 'primera', 'noviembre26', ['noche', 'noche'], { 15: 'trabajado' });
const siguienteTrabajado = calcularJornadas(1, 'segunda', 'noviembre26', ['noche', 'noche', 'noche'], { anterior: 'trabajado' });
assert.equal(cierreTrabajado.horas[1].feriado, 2);
assert.equal(cierreTrabajado.horas[1].noc100, cierreNormal.horas[1].noc100);
assert.equal(siguienteTrabajado.horas[0].feriado, 6);
assert.equal(siguienteTrabajado.horas[0].nocturnas, siguienteNormal.horas[0].nocturnas);

// Los domingos sin turno y sábados nocturnos no generan una jornada.
assert.equal(sinFeriado.jornadas.some(j => j.id === '4'), false);
assert.equal(cierre.jornadas.some(j => j.id === '7'), false);
console.log('Pruebas de feriados quincenales aprobadas');
