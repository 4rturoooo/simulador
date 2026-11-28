/* =====================================================================
   Simulador de Ahorro e Inversión con Interés Compuesto
   Proyecto ABPro · Funciones y Matrices · Analista Programador
   ---------------------------------------------------------------------
   Variables de contexto:
     C0 = monto inicial ($)        A = aporte mensual ($)
     r  = tasa anual (decimal)     i = r / 12 (tasa mensual)
     n  = años                     m = 12 · n (número de aportes)
     pi = inflación anual (decimal)
   ===================================================================== */

// ---------- Pregunta 1: sucesión geométrica (capital inicial) ----------
// C(n) = C0 · (1 + r)^n  →  cada año se multiplica por la razón (1 + r)
function capitalCompuesto(C0, r, n) {
  return C0 * Math.pow(1 + r, n);
}

// ---------- Pregunta 2: sumatoria (valor futuro de los aportes) ----------
// Forma 1: ciclo for que suma cada aporte capitalizado
//   VF = Σ A · (1 + i)^k, con k = 0 … m − 1
function valorFuturoAportesCiclo(A, r, n) {
  const i = r / 12;
  const m = 12 * n;
  let vf = 0;
  for (let k = 0; k < m; k++) {
    vf += A * Math.pow(1 + i, k);
  }
  return vf;
}

// Forma 2: fórmula cerrada de la serie geométrica
//   VF = A · [(1 + i)^m − 1] / i
function valorFuturoAportesFormula(A, r, n) {
  const i = r / 12;
  const m = 12 * n;
  if (i === 0) return A * m; // sin interés solo se acumulan los aportes
  return A * (Math.pow(1 + i, m) - 1) / i;
}

// Valor total de la inversión al cabo de n años
function valorFuturo(C0, A, r, n) {
  return capitalCompuesto(C0, r, n) + valorFuturoAportesFormula(A, r, n);
}

function totalAportado(C0, A, n) {
  return C0 + A * 12 * n;
}

// ---------- Pregunta 3: interés simple (función lineal) e inflación ----------
// C(n) = C0 · (1 + r · n)  →  sucesión aritmética de diferencia C0 · r
function capitalSimple(C0, r, n) {
  return C0 * (1 + r * n);
}

// Rentabilidad real: rr = (1 + r) / (1 + pi) − 1
function rentabilidadReal(r, pi) {
  return (1 + r) / (1 + pi) - 1;
}

// Valor en pesos de hoy: VF / (1 + pi)^n
function valorReal(valor, pi, n) {
  return valor / Math.pow(1 + pi, n);
}

// ---------- Matrices: escenarios × plazos (arreglo bidimensional) ----------
const TASAS = [0.04, 0.06, 0.08];               // vector r
const NOMBRES = ['Conservador 4 %', 'Moderado 6 %', 'Optimista 8 %'];
const PLAZOS = [5, 10, 20];                      // columnas de la matriz

// M[f][c] = valor futuro con la tasa de la fila f y el plazo de la columna c
function matrizValorFuturo(C0, A) {
  const M = [];
  for (let f = 0; f < TASAS.length; f++) {
    M[f] = [];
    for (let c = 0; c < PLAZOS.length; c++) {
      M[f][c] = valorFuturo(C0, A, TASAS[f], PLAZOS[c]);
    }
  }
  return M;
}

// S[f][c] = total aportado (igual en todas las filas)
function matrizAportado(C0, A) {
  const S = [];
  for (let f = 0; f < TASAS.length; f++) {
    S[f] = [];
    for (let c = 0; c < PLAZOS.length; c++) {
      S[f][c] = totalAportado(C0, A, PLAZOS[c]);
    }
  }
  return S;
}

// Resta de matrices: D = M − S (intereses ganados)
function restarMatrices(M, S) {
  const D = [];
  for (let f = 0; f < M.length; f++) {
    D[f] = [];
    for (let c = 0; c < M[f].length; c++) {
      D[f][c] = M[f][c] - S[f][c];
    }
  }
  return D;
}

// ======================= Formato de números =======================
const formatoPesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

function pesos(valor) {
  return formatoPesos.format(Math.round(valor));
}

function porcentaje(valor, decimales) {
  return (valor * 100).toLocaleString('es-CL', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }) + ' %';
}

function pesosCorto(valor) {
  if (valor >= 1e6) return '$' + (valor / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 1 }) + ' M';
  if (valor >= 1e3) return '$' + Math.round(valor / 1e3).toLocaleString('es-CL') + ' mil';
  return '$' + Math.round(valor);
}

// ======================= Gráficos (SVG propio) =======================
// series: [{ nombre, color, valores: [...], area: bool, punteada: bool }]
function dibujarGrafico(idContenedor, etiquetasX, series, descripcion) {
  const contenedor = document.getElementById(idContenedor);
  // El ancho del dibujo es el ancho real del contenedor, así el texto no se achica en el celular
  const W = Math.max(300, Math.round(contenedor.clientWidth || 800));
  const H = W < 600 ? 260 : 340;
  const margen = { izq: W < 600 ? 66 : 80, der: 16, arr: 16, aba: 40 };
  const anchoUtil = W - margen.izq - margen.der;
  const altoUtil = H - margen.arr - margen.aba;

  // Valor máximo de todas las series para la escala del eje Y
  let maximo = 0;
  for (const s of series) {
    for (const v of s.valores) {
      if (v > maximo) maximo = v;
    }
  }
  if (maximo <= 0) maximo = 1;
  const paso = pasoRedondo(maximo / 4);
  const tope = Math.ceil(maximo / paso) * paso;

  const total = etiquetasX.length;
  const x = (k) => margen.izq + (total === 1 ? 0 : (k * anchoUtil) / (total - 1));
  const y = (v) => margen.arr + altoUtil - (v / tope) * altoUtil;

  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${descripcion}">`;

  // Líneas guía y etiquetas del eje Y
  for (let v = 0; v <= tope + paso / 2; v += paso) {
    svg += `<line class="grid" x1="${margen.izq}" x2="${W - margen.der}" y1="${y(v)}" y2="${y(v)}"/>`;
    svg += `<text class="eje" x="${margen.izq - 10}" y="${y(v) + 4}" text-anchor="end">${pesosCorto(v)}</text>`;
  }

  // Etiquetas del eje X (como máximo unas 10)
  const salto = Math.max(1, Math.ceil(total / (W < 600 ? 6 : 10)));
  for (let k = 0; k < total; k += salto) {
    svg += `<text class="eje" x="${x(k)}" y="${H - 12}" text-anchor="middle">${etiquetasX[k]}</text>`;
  }

  // Curvas
  for (const s of series) {
    let d = '';
    s.valores.forEach((v, k) => {
      d += (k === 0 ? 'M' : 'L') + x(k).toFixed(1) + ' ' + y(v).toFixed(1) + ' ';
    });
    if (s.area) {
      svg += `<path d="${d}L${x(total - 1).toFixed(1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="${s.color}" opacity="0.12"/>`;
    }
    const guiones = s.punteada ? ' stroke-dasharray="8 6"' : '';
    svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"${guiones}/>`;
  }
  svg += '</svg>';

  let leyenda = '<div class="leyenda">';
  for (const s of series) {
    leyenda += `<span><i class="${s.punteada ? 'punteada' : ''}" style="background:${s.color}"></i>${s.nombre}</span>`;
  }
  leyenda += '</div>';

  contenedor.innerHTML = svg + leyenda;
}

// Paso "redondo" para el eje Y (1, 2, 2,5 o 5 por una potencia de 10)
function pasoRedondo(bruto) {
  const potencia = Math.pow(10, Math.floor(Math.log10(bruto)));
  const f = bruto / potencia;
  const base = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return base * potencia;
}

// ======================= Lectura de datos =======================
function leerNumero(id, minimo, porDefecto) {
  const valor = parseFloat(document.getElementById(id).value);
  if (isNaN(valor) || valor < minimo) return porDefecto;
  return valor;
}

function leerDatos() {
  return {
    C0: leerNumero('montoInicial', 0, 0),
    A: leerNumero('aporteMensual', 0, 0),
    r: leerNumero('tasaAnual', 0, 0) / 100,
    n: Math.round(Math.min(leerNumero('anos', 1, 1), 60)),
    edad: Math.round(leerNumero('edad', 0, 20)),
    pi: leerNumero('inflacion', 0, 0) / 100,
    referencia: leerNumero('depositoReferencia', 0, 0)
  };
}

function escribir(id, texto) {
  document.getElementById(id).textContent = texto;
}

// ======================= Actualización de la página =======================
function actualizar() {
  const d = leerDatos();

  // ----- Resultado principal -----
  const final = valorFuturo(d.C0, d.A, d.r, d.n);
  const aportado = totalAportado(d.C0, d.A, d.n);
  const intereses = final - aportado;

  escribir('resAportado', pesos(aportado));
  escribir('resFinal', pesos(final));
  escribir('resIntereses', pesos(intereses));
  escribir('resPorcentaje', final > 0 ? porcentaje(intereses / final, 1) : '—');
  escribir('resReal', pesos(valorReal(final, d.pi, d.n)));
  escribir('resRentReal', porcentaje(rentabilidadReal(d.r, d.pi), 2));
  escribir('resEdad', (d.edad + d.n) + ' años');

  // Verificación: la sumatoria (ciclo for) y la fórmula cerrada deben coincidir
  const conCiclo = valorFuturoAportesCiclo(d.A, d.r, d.n);
  const conFormula = valorFuturoAportesFormula(d.A, d.r, d.n);
  if (Math.abs(conCiclo - conFormula) < 0.5) {
    escribir('verificacion', '✓ Verificado: la sumatoria con ciclo for y la fórmula cerrada dan el mismo valor futuro de los aportes (' + pesos(conFormula) + ').');
  } else {
    escribir('verificacion', 'Atención: el ciclo for (' + pesos(conCiclo) + ') y la fórmula (' + pesos(conFormula) + ') no coinciden.');
  }

  // ----- (a) Evolución año a año -----
  const etiquetas = [], valores = [], aportes = [];
  let filas = '';
  for (let ano = 0; ano <= d.n; ano++) {
    const v = valorFuturo(d.C0, d.A, d.r, ano);
    const ap = totalAportado(d.C0, d.A, ano);
    etiquetas.push(ano);
    valores.push(v);
    aportes.push(ap);
    if (ano > 0) {
      filas += `<tr><td>${ano}</td><td>${d.edad + ano}</td><td>${pesos(ap)}</td><td>${pesos(v)}</td><td>${pesos(v - ap)}</td><td>${pesos(valorReal(v, d.pi, ano))}</td></tr>`;
    }
  }
  document.querySelector('#tablaAnual tbody').innerHTML = filas;
  dibujarGrafico('graficoEvolucion', etiquetas, [
    { nombre: 'Valor de la inversión', color: '#3A5BA0', valores: valores, area: true },
    { nombre: 'Total aportado', color: '#9AA3B2', valores: aportes, punteada: true }
  ], 'Evolución del valor de la inversión y del total aportado por año');

  // ----- (b) Interés simple vs. compuesto -----
  const simple = [], compuesto = [];
  for (let ano = 0; ano <= d.n; ano++) {
    simple.push(capitalSimple(d.referencia, d.r, ano));
    compuesto.push(capitalCompuesto(d.referencia, d.r, ano));
  }
  dibujarGrafico('graficoSimple', etiquetas, [
    { nombre: 'Interés compuesto (exponencial)', color: '#3A5BA0', valores: compuesto },
    { nombre: 'Interés simple (lineal)', color: '#D97A1E', valores: simple }
  ], 'Comparación entre interés simple y compuesto');
  escribir('resSimple', pesos(simple[d.n]));
  escribir('resCompuesto', pesos(compuesto[d.n]));
  escribir('resDiferencia', pesos(compuesto[d.n] - simple[d.n]));

  // ----- (c) Empezar antes o después (misma edad final) -----
  const opciones = [
    { titulo: 'Si hubieras empezado 5 años antes', anos: d.n + 5, inicio: d.edad - 5 },
    { titulo: 'Empezando hoy', anos: d.n, inicio: d.edad },
    { titulo: 'Si esperas 5 años', anos: d.n - 5, inicio: d.edad + 5 }
  ];
  let tarjetas = '';
  for (const op of opciones) {
    const clase = op.titulo === 'Empezando hoy' ? 'tarjeta acento' : 'tarjeta';
    if (op.anos <= 0) {
      tarjetas += `<div class="${clase}"><span>${op.titulo}</span><strong>—</strong><small>Con un plazo de 5 años o menos no queda tiempo para ahorrar.</small></div>`;
    } else {
      const vf = valorFuturo(d.C0, d.A, d.r, op.anos);
      tarjetas += `<div class="${clase}"><span>${op.titulo}</span><strong>${pesos(vf)}</strong><small>Desde los ${op.inicio} años · ${op.anos} años · aportas ${pesos(totalAportado(d.C0, d.A, op.anos))}</small></div>`;
    }
  }
  document.getElementById('tarjetasInicio').innerHTML = tarjetas;

  if (d.n > 5 && final > 0) {
    const despues = valorFuturo(d.C0, d.A, d.r, d.n - 5);
    const perdida = final - despues;
    const menosAportado = aportado - totalAportado(d.C0, d.A, d.n - 5);
    escribir('conclusionInicio', `Postergar 5 años reduce tu resultado final en ${porcentaje(perdida / final, 1)} (${pesos(perdida)} menos), aunque solo aportarías ${pesos(menosAportado)} menos.`);
  } else {
    escribir('conclusionInicio', 'Aumenta los años invirtiendo a más de 5 para ver el costo de postergar.');
  }

  // ----- (d) Escenarios y matrices -----
  const curvas = [[], [], []];
  for (let ano = 0; ano <= d.n; ano++) {
    for (let f = 0; f < TASAS.length; f++) {
      curvas[f].push(valorFuturo(d.C0, d.A, TASAS[f], ano));
    }
  }
  dibujarGrafico('graficoEscenarios', etiquetas, [
    { nombre: NOMBRES[2], color: '#1F2330', valores: curvas[2] },
    { nombre: NOMBRES[1], color: '#3A5BA0', valores: curvas[1] },
    { nombre: NOMBRES[0], color: '#8FB0E6', valores: curvas[0] }
  ], 'Valor de la inversión en tres escenarios de tasa');

  const M = matrizValorFuturo(d.C0, d.A);
  const S = matrizAportado(d.C0, d.A);
  const D = restarMatrices(M, S);
  document.getElementById('tablaM').innerHTML = tablaMatriz(M, true);
  document.getElementById('tablaD').innerHTML = tablaMatriz(D, true);
  escribir('notaS', 'S = total aportado, igual en cada fila: ' + PLAZOS.map((p, c) => p + ' años → ' + pesos(S[0][c])).join(' · ') + '.');
}

function tablaMatriz(matriz, conNombres) {
  let html = '<thead><tr>' + (conNombres ? '<th>Escenario</th>' : '');
  for (const p of PLAZOS) html += `<th>${p} años</th>`;
  html += '</tr></thead><tbody>';
  for (let f = 0; f < matriz.length; f++) {
    html += '<tr>' + (conNombres ? `<td>${NOMBRES[f]}</td>` : '');
    for (let c = 0; c < matriz[f].length; c++) html += `<td>${pesos(matriz[f][c])}</td>`;
    html += '</tr>';
  }
  return html + '</tbody>';
}

// ======================= Ejemplos de la presentación =======================
const EJEMPLOS = {
  presentacion: { montoInicial: 0, aporteMensual: 30000, tasaAnual: 6, anos: 10, edad: 20, inflacion: 4.5 },
  p4: { montoInicial: 0, aporteMensual: 30000, tasaAnual: 6, anos: 45, edad: 20, inflacion: 4.5 }
};

document.querySelectorAll('[data-ejemplo]').forEach((boton) => {
  boton.addEventListener('click', () => {
    const datos = EJEMPLOS[boton.dataset.ejemplo];
    for (const id in datos) document.getElementById(id).value = datos[id];
    actualizar();
    document.getElementById('formulario').scrollIntoView({ behavior: 'smooth' });
  });
});

// Recalcular cada vez que cambia un dato
document.querySelectorAll('input').forEach((campo) => campo.addEventListener('input', actualizar));

// Redibujar los gráficos si cambia el ancho de la ventana
let esperaRedimension;
window.addEventListener('resize', () => {
  clearTimeout(esperaRedimension);
  esperaRedimension = setTimeout(actualizar, 200);
});

actualizar();
