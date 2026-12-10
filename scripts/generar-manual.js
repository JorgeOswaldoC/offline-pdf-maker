/* Regenera el manual de usuario con los colores de la aplicación. */
const { jsPDF } = require('../js/libs/jspdf.umd.min.js');
const path = require('path');
const doc = new jsPDF({unit:'mm', format:'a4', compress:true, putOnlyUsedFonts:true});
const fs = require('fs');
for (const [file, weight] of [['NotoSans-Regular.ttf','normal'], ['NotoSans-Bold.ttf','bold']]) {
  doc.addFileToVFS(file, fs.readFileSync(path.join(__dirname, 'fonts', file)).toString('base64'));
  doc.addFont(file, 'NotoSans', weight);
}

const W = 210, H = 297, left = 18, right = 192;
const C = {bg:'#0f1724', surface:'#1a2035', card:'#212d40', text:'#e5edf8', muted:'#a8b9cd', blue:'#4a9eff', green:'#4ade80', amber:'#fbbf24', line:'#38506e', teal:'#00b69e', brown:'#b8895e', red:'#c35162'};
let y = 0;
function page(title, eyebrow) {
  if (doc.getNumberOfPages() > 1 || y) doc.addPage();
  doc.setFillColor(C.bg); doc.rect(0,0,W,H,'F');
  doc.setFillColor(C.surface); doc.rect(0,0,W,19,'F');
  doc.setFont('NotoSans','bold'); doc.setFontSize(10); doc.setTextColor(C.text); doc.text('FICHARIUM',left,12);
  doc.setFont('NotoSans','normal'); doc.setFontSize(8); doc.setTextColor(C.muted); doc.text('MANUAL DE USO',right,12,{align:'right'});
  y = 31;
  doc.setFont('NotoSans','bold'); doc.setFontSize(9); doc.setTextColor(C.blue); doc.text(eyebrow.toUpperCase(),left,y); y += 9;
  doc.setFontSize(22); doc.setTextColor(C.text); doc.text(title,left,y); y += 12;
}
function ensure(height) { if (y + height > 277) { page('Continuación','Manual de uso'); } }
function heading(text) { ensure(13); y += 3; doc.setFont('NotoSans','bold'); doc.setFontSize(13); doc.setTextColor(C.text); doc.text(text,left,y); y += 7; }
function para(text, options={}) {
  doc.setFont('NotoSans',options.bold?'bold':'normal'); doc.setFontSize(options.size || 10); doc.setTextColor(options.color || C.muted);
  const lines = doc.splitTextToSize(text, right-left); const height = lines.length * 5.1;
  ensure(height+4); doc.text(lines,left,y,{lineHeightFactor:1.45}); y += height + 3;
}
function bullet(text) {
  doc.setFont('NotoSans','normal'); doc.setFontSize(10); const lines=doc.splitTextToSize(text,right-left-7); ensure(lines.length*5.1+3);
  doc.setFillColor(C.blue); doc.circle(left+1,y-1,0.7,'F'); doc.setTextColor(C.muted); doc.text(lines,left+6,y,{lineHeightFactor:1.45}); y += lines.length*5.1+2;
}
function box(title, lines) {
  const formatted=[]; doc.setFont('NotoSans','normal'); doc.setFontSize(9.5);
  for(const line of lines) formatted.push(...doc.splitTextToSize(line,right-left-12));
  const height=14+formatted.length*5; ensure(height+5);
  doc.setFillColor(C.card); doc.setDrawColor(C.line); doc.roundedRect(left,y-4,right-left,height,3,3,'FD');
  doc.setFont('NotoSans','bold'); doc.setFontSize(10); doc.setTextColor(C.text); doc.text(title,left+6,y+3);
  doc.setFont('NotoSans','normal'); doc.setFontSize(9.5); doc.setTextColor(C.muted); doc.text(formatted,left+6,y+10,{lineHeightFactor:1.45}); y += height+5;
}
function columnHeading(text,x,y,w) {
  doc.setFont('NotoSans','bold'); doc.setFontSize(10); doc.setTextColor(C.text); doc.text(text,x,y);
  doc.setDrawColor(C.line); doc.line(x,y+2,w+x,y+2); return y+8;
}
function columnText(text,x,y,w,size=8.5,color=C.muted) {
  doc.setFont('NotoSans','normal'); doc.setFontSize(size); doc.setTextColor(color);
  const lines=doc.splitTextToSize(text,w); doc.text(lines,x,y,{lineHeightFactor:1.35});
  return y+lines.length*size*0.48+2;
}
function mathBox(text,x,y,w) {
  doc.setFont('NotoSans','normal'); doc.setFontSize(9.2);
  const lines=doc.splitTextToSize(text,w-10); const height=8+lines.length*4.4;
  doc.setFillColor(C.card); doc.setDrawColor(C.line); doc.roundedRect(x,y,w,height,2,2,'FD');
  doc.setTextColor(C.text); doc.text(lines,x+w/2,y+5,{align:'center',lineHeightFactor:1.2});
  return y+height+2.2;
}
function columnBullet(text,x,y,w) {
  doc.setFont('NotoSans','normal'); doc.setFontSize(8.5);
  const lines=doc.splitTextToSize(text,w-7); doc.setFillColor(C.blue); doc.circle(x+1,y-1,0.65,'F');
  doc.setTextColor(C.muted); doc.text(lines,x+5,y,{lineHeightFactor:1.35});
  return y+lines.length*4.2+2;
}
page('Guía de uso','Ficharium');
doc.setFillColor(C.teal); doc.roundedRect(left,y,29,23,3,3,'F'); doc.setFillColor('#f7f0e2'); doc.roundedRect(left+6,y-5,18,14,1,1,'F'); doc.setFillColor(C.teal); doc.roundedRect(left,y+5,29,18,3,3,'F'); doc.setFillColor('#ff8626'); doc.roundedRect(left+3,y+7,7,2.5,1,1,'F');
y += 34;
para('Una aplicación para organizar mediciones, fichas y experimentos desde la computadora o el teléfono.',{size:12,color:C.text});
heading('Cinco colecciones');
bullet('Cuevas · café: exploración, agua, variables ambientales, equipos, notas y fotos.');
bullet('Radón en Casas · amarillo: vivienda, electretos y concentración de radón.');
bullet('Agua físicoquímico · azul: identificación de muestras, pH, EC y otras variables.');
bullet('Parámetros de Emergencia · verde: diseño y seguimiento de semillas.');
bullet('Close Chamber · rojo: diseño por pesos, granulometría opcional y medición de radón.');
box('Abre la aplicación',['https://jorgeoswaldoc.github.io/offline-pdf-maker/','Puedes añadir Ficharium a la pantalla de inicio desde tu navegador.', `Actualizado: ${new Intl.DateTimeFormat('es-EC',{dateStyle:'long',timeZone:'America/Guayaquil'}).format(new Date())}.` ]);
page('Primeros pasos','Acceso y navegación');
heading('Instalar o abrir');
para('Abre el enlace de la portada. En Android usa la opción de instalación del navegador. En iPhone abre la página en Safari y selecciona Compartir y después Añadir a pantalla de inicio.');
para('En la app instalada, la cabecera reserva espacio para la barra de estado del teléfono. El título, el menú y la flecha de regreso permanecen accesibles al desplazarte. Para recibir una corrección, abre con conexión, recarga y vuelve a abrir la app.');
heading('Crear y abrir fichas');
bullet('Elige una colección. Si está vacía, usa el botón para crear la primera ficha; después utiliza el botón +.');
bullet('Las fichas abren desde arriba. Al regresar al selector de colecciones, se recupera su posición anterior, también con Atrás del navegador.');
bullet('Las tarjetas ofrecen acciones según el tipo de ficha: editar, exportar y eliminar. La eliminación pide confirmación.');
heading('Sobre Ficharium');
para('En el menú de la pantalla principal, Sobre Ficharium abre el PDF incluido con esta versión. También puedes descargarlo o abrirlo en otra pestaña. Tras la carga inicial por HTTPS, el manual forma parte de los recursos disponibles sin conexión.');
heading('Datos en el dispositivo');
para('Las fichas y fotografías se guardan en el navegador. Los datos de cada dispositivo y de cada dirección son independientes: GitHub Pages y un servidor local no comparten automáticamente los registros.');
heading('Números, signos y decimales');
para('Los campos numéricos usan el teclado completo para acceder a + y −. Puedes escribir coma o punto: la app muestra el punto inmediatamente. Al guardar se conservan los decimales escritos: 0.130 sigue siendo 0.130. Las cantidades enteras conservan sus límites; fechas y horas usan sus selectores.');
box('Antes de limpiar o cambiar de dispositivo',['Exporta un respaldo JSON y comprueba que el archivo se haya guardado. Después impórtalo en la otra instalación.']);
page('Cuevas','Exploración · Café');
heading('1. Detalles de cueva');
para('Identifica la cueva, provincia, cantón y punto. Registra la fecha y hora inicial y la hora de fin, que es obligatoria; añade la fecha final si corresponde y la sección transversal. Los datos se guardan automáticamente.');
bullet('Si hay agua, marca Sí: se despliegan tipo de agua (corriendo o estancada) y propiedades fisicoquímicas. Se mantienen dentro de Detalles de cueva y se agrupan también en el PDF.');
bullet('Introduce valores numéricos para pH, temperatura en °C, EC en µS/cm, TDS en ppm y salinidad en ppm o %. Estas variables son opcionales en Cuevas; las unidades se eligen o muestran fuera del cuadro de valor.');
heading('2–4. Parámetros y equipos');
para('Registra los parámetros ambientales y los equipos utilizados con Sí o No. Si utilizas dosímetro, el valor final es obligatorio: selecciona µSv o mSv junto a la lectura. Su recuadro tiene el mismo ancho que GammaScout y AlphaE. En el PDF aparecen Dosímetros, Sí/No, Valor final y la dosis con unidad.');
bullet('La protección contra la humedad pertenece a AlphaE: funda protectora y desecante. El selector Sonda pertenece a SaphyRAD; incluye Sin sonda, AB16 y GSP145.');
heading('5–6. Notas y fotografías');
para('Añade fotos desde el selector del dispositivo: fototeca, cámara o archivos según el navegador. Todas las fichas con fotos usan este selector, sin cámara forzada. Puedes retirar una foto desde su miniatura. El PDF incluye las notas y una fotografía por página, conservando su proporción. El JSON incluye los archivos de las fotografías.');
box('Guardar y exportar',['La tarjeta indica Completa o Parcial y Solo en este dispositivo. Usa Editar, PDF, JSON o eliminar. Antes de exportar el PDF, revisa los campos obligatorios y el valor final del dosímetro cuando esté activado.']);

page('Radón en Casas','Vivienda y medición · Amarillo');
heading('1–2. Sitio y vivienda');
para('Registra nombres completos, provincia, cantón, parroquia y número de cuadra. El barrio y el código de casa son opcionales. Latitud, longitud y altura son obligatorias: puedes ingresarlas con signo o solicitarlas al dispositivo. Si este no aporta altura, escríbela manualmente.');
para('Completa las características de la vivienda: construcción, posición respecto al terreno, materiales, climatización, humedad, grietas y uso de sótano. El esquema ilustra la posición seleccionada.');
heading('3. Datos de medición');
bullet('Selecciona Short-term (SST) o Long-term (SLT), código del electreto, fechas y horas iniciales y finales, voltajes y fondo gamma. El fondo gamma se ingresa en µSv/h; no debe ser negativo.');
bullet('Duración inclusiva: SST de 2 a 7 días; SLT de 30 a 120 días. Se calcula con fechas y horas completas. El aviso de duración aparece cuando están completas y el intervalo no cumple el rango.');
bullet('El voltaje inicial debe ser positivo; el final, no negativo y menor que el inicial. La altura y los datos anteriores permiten calcular concentración y error absoluto.');
heading('4–6. Equipos, notas y fotos');
para('Selecciona AlphaE, GammaScout o SaphyRAD y su sonda si corresponde. Añade observaciones y fotografías. Las seis secciones están numeradas; las fichas se guardan automáticamente.');
box('Resultados y descargas',['El PDF muestra las unidades junto al valor: volt, µSv/h, días y Bq/m³. La tarjeta y el formulario ofrecen PDF, CSV y JSON; la colección permite descargar CSV de todas las fichas. El CSV conserva datos generales y de medición, sin tipo de espacio ni piso de medición.']);

page('Agua físicoquímico','Muestras y variables · Azul');
heading('1. Datos de muestra');
para('Nombre muestra y Lugar son obligatorios. Latitud, longitud y altura son opcionales: ingrésalas manualmente o solicita la ubicación del dispositivo. Puedes usar signos + y −.');
bullet('Tipo de muestra obligatorio: Agua de cueva, Agua de río, Agua de Mar o Suspensión suelo-agua.');
bullet('Selecciona obligatoriamente Estancada o Corriendo, y el tipo de medición in situ o in vitro. Completa la fecha y hora de la medida.');
heading('2. Variables de medición');
bullet('pH y EC son obligatorios. pH no lleva unidad y EC se registra en µS/cm.');
bullet('Opcionales: temperatura en °C, TDS en ppm y salinidad en ppm o %. Para salinidad selecciona la unidad en su desplegable.');
bullet('Todos los valores deben ser numéricos. El formulario separa nombre, valor y unidad; en el PDF la unidad acompaña al valor. La temperatura admite valores negativos.');
heading('3–4. Observaciones y fotografías');
para('Añade notas y evidencia fotográfica como en Cuevas. Las fotos se incluyen en el PDF, una por página y sin deformación, y en el respaldo JSON.');
heading('Tarjetas y acciones');
para('La tarjeta identifica nombre de muestra, lugar y fecha, y muestra Completa o Parcial y Solo en este dispositivo. Usa Editar, PDF, CSV, JSON o eliminar. El botón + crea otra ficha; en una colección vacía aparece Crear ficha.');
box('Base de datos y respaldo',['El CSV individual o conjunto incluye identificación, ubicación, tipo y estado de muestra, fecha/hora, variables con sus unidades y observaciones. El menú permite importar o exportar JSON de esta colección. Los archivos CSV no sustituyen un respaldo JSON con fotos.']);

page('Parámetros de Emergencia','Diseño y seguimiento');
heading('Crear el diseño');
para('La primera entrada desde un navegador y una dirección solicita el código de acceso. Selecciona Crear experimento y completa identificación, especies, tratamientos, repeticiones, semillas y duración. Revisa el total antes de crear.');
heading('Registrar observaciones');
para('Abre el experimento, elige una especie y tratamiento, y registra cada semilla por día. Los estados incluyen siembra, emergencia, no emergencia, muerte y observación. El botón CSV descarga los datos del tratamiento.');
heading('Resultados y exportaciones');
bullet('El menú del experimento permite exportar CSV completo, generar Excel, respaldar JSON y producir etiquetas PDF.');
bullet('Cuando hay registros en una especie, se puede abrir la gráfica de mortalidad con su tabla resumen y descargar PNG o PDF.');
bullet('Al final puedes marcar el experimento como completado o devolverlo a parcial.');
box('Acceso local',['El código se recuerda en ese navegador y esa dirección. Es una barrera local y no cifra los registros ni crea cuentas.']);
page('Close Chamber','Diseño y registro · Rojo');
heading('Crear o modificar el diseño');
para('Selecciona Alimentos, Fertilizantes u Otro; en este último caso especifica el tipo de material. El nombre del material, el responsable, las coordenadas y la altura son obligatorios. Marca y origen son opcionales.');
bullet('Indica si incluirás granulometría. Si eliges Sí, completa su cantidad y sus valores: se mantiene una tabla por granulometría. Si eliges No, se utiliza una tabla general; PDF y CSV omiten esa variable.');
bullet('Siempre hay al menos un peso. Escribe la cantidad y los valores, y decide si incluyes grupo de control. Los tratamientos son granulometrías por pesos, o solo pesos cuando no hay granulometría.');
heading('Mediciones y guardado por fila');
para('La columna Peso tiene el ancho de Electreto. Para guardar, completa peso, SST o SLT, código único, fecha y hora inicial, voltaje inicial y fecha final. La hora final, el voltaje final y el fondo gamma en µSv/h pueden completarse después.');
bullet('SST admite 2–7 días y SLT 30–120 días. El voltaje inicial debe ser positivo y el final debe ser no negativo y menor que el inicial. La altura es necesaria para el cálculo.');
bullet('Guarda con el disco. Amarillo: edición o guardada pendiente. Verde: guardada con concentración calculada. El lápiz habilita la edición conservando todas las lecturas, incluso si se guardaron con coma decimal. Vuelve a guardar los cambios. Los avisos rojos indican los datos iniciales faltantes; el texto se ajusta a la pantalla.');
heading('Evidencia y archivos');
para('Antes de descargar, agrega observaciones y fotos. El PDF incluye diseño, mediciones, notas y una foto por página. El JSON conserva los registros y las fotografías. Puedes exportar CSV por experimento o de toda la colección.');
box('Estado del experimento',['Marca el experimento como Completado o vuelve a Parcial. Editar diseño conserva las filas compatibles; no puedes quitar pesos o grupos con registros sin resolver antes esas filas.']);

page('Cálculo de radón','Radón en Casas y Close Chamber · Referencia técnica');
const lx=left, lw=82, rx=108, rw=84;
let ly=columnHeading('Ecuaciones aplicadas',lx,y,lw);
ly=columnText('Ficharium calcula T con la diferencia exacta entre fecha y hora inicial y final. Las expresiones siguientes muestran el método y las unidades que aplica la versión actual.',lx,ly,lw,8.4);
ly=mathBox('CF = A + B · ln((Vᵢ + V_f) / 2)',lx,ly,lw);
ly=mathBox('BGₙGy/h = 1000 · BGµSv/h',lx,ly,lw);
ly=mathBox('C = [(Vᵢ - V_f)/(T · CF) - (BGₙGy/h · G)/8.696] · 37 · ElevCF',lx,ly,lw);
ly=mathBox('E₁ = 5;  E₂ = (2^(1/2)/(Vᵢ - V_f)) · 100;  E₃ = (3.7/C) · 100',lx,ly,lw);
ly=mathBox('E_total = (E₁² + E₂² + E₃²)^(1/2)',lx,ly,lw);
ly=mathBox('Error absoluto = |C · E_total / 100| Bq/m³',lx,ly,lw);
ly=mathBox('ElevCF = 0.79 + (6 · 3.28084 · h) / 100000',lx,ly,lw);
ly+=4;
ly=columnText('C se informa en Bq/m³. El error porcentual E_total se redondea a tres decimales; la concentración y su error absoluto se reportan con tres decimales.',lx,ly,lw,8.1);

let ry=columnHeading('Restricciones de la aplicación',rx,y,rw);
ry=columnBullet('SST: duración inclusiva de 2 a 7 días. SLT: de 30 a 120 días. El intervalo se calcula en días decimales con fecha y hora.',rx,ry,rw);
ry=columnBullet('Voltajes: Vᵢ debe ser mayor que cero y 0 <= V_f < Vᵢ.',rx,ry,rw);
ry=columnBullet('El fondo gamma BG es obligatorio y no puede ser negativo. Se ingresa en µSv/h y se convierte a nGy/h multiplicando por 1000.',rx,ry,rw);
ry=columnBullet('La altura sobre el nivel del mar debe ser un valor numérico. La versión actual usa ElevCF = 0.79 + (6 × 3.28084 × h)/100000 para SST y SLT.',rx,ry,rw);
ry=columnBullet('Si faltan datos, el intervalo está fuera del rango o C es cero/no finita, la aplicación no presenta un resultado calculado.',rx,ry,rw);
ry=columnHeading('Coeficientes usados',rx,ry+1,rw);
ry=columnText('SST: A = 0.314473; B = 0.260619; G = 0.087.\nSLT: A = 0.031243; B = 0.021880; G = 0.087.',rx,ry,rw,8.4,C.text);
ry=columnHeading('Referencia y alcance',rx,ry+1,rw);
ry=columnText('Referencia técnica: E-PERM® System User’s Manual, versión 4.0.2, Rad Elec Inc., 7 de junio de 2026; apartados de factores de calibración, corrección por elevación y algoritmos (pp. 46–53).',rx,ry,rw,8.2);
ry=columnText('Ficharium implementa la expresión y los coeficientes indicados en esta página. Es una adaptación de la aplicación: el manual del fabricante describe correcciones por configuración de cámara y otros términos que no se incorporan todos en este cálculo.',rx,ry,rw,8.2,C.amber);
const manualUrl='https://www.radelec.com/manuals/E-PERM%20System%20User%27s%20Manual.pdf';
doc.setFont('NotoSans','normal'); doc.setFontSize(7.3); doc.setTextColor(C.blue);
const manualLink='Abrir el manual oficial de Rad Elec'; doc.text(manualLink,rx,ry+1);
doc.link(rx,ry-3,doc.getTextWidth(manualLink),5,{url:manualUrl});

page('Respaldos y privacidad','Datos locales');
heading('Menú y respaldo');
para('El menú de hamburguesa permite importar archivos JSON y exportar respaldos generales o por colección. El respaldo general incluye fichas, fotos y experimentos de plantas. Al importar un identificador existente se actualiza ese registro.');
para('Limpiar caché y datos elimina fichas, fotos, experimentos y caché de este navegador después de confirmar. Exporta antes un JSON y comprueba que el archivo se haya guardado. La aplicación no sincroniza registros entre dispositivos.');
heading('Qué archivo elegir');
bullet('PDF: ficha legible, resultados y fotografías para revisar, descargar o compartir. La vista previa dispone de esos botones; compartir depende de las funciones del navegador.');
bullet('CSV: datos tabulares para una base de datos u hoja de cálculo. Las unidades están en las columnas y los números decimales usan punto. No contiene las fotografías.');
bullet('JSON: respaldo para volver a importar fichas y sus fotografías. Los experimentos de semillas también se incluyen en los respaldos generales.');
heading('Sin conexión y actualizaciones');
para('Abre la aplicación una vez con conexión por HTTPS para descargar sus recursos. Después puede funcionar sin conexión en ese navegador. Para obtener una versión nueva, vuelve a conectarte y recarga; no necesitas borrar los datos.');
box('Cambiar de teléfono o dirección',['Los datos son locales al navegador y a la dirección web. Exporta JSON antes de cambiar de teléfono, de navegador o del servidor local a GitHub Pages. Importa ese respaldo en el destino.']);
const count=doc.getNumberOfPages();for(let i=1;i<=count;i++){doc.setPage(i);doc.setDrawColor(C.line);doc.line(left,283,right,283);doc.setFont('NotoSans','normal');doc.setFontSize(8);doc.setTextColor(C.muted);doc.text('Ficharium · Manual de uso',left,289);doc.text(`${i} / ${count}`,right,289,{align:'right'});}
doc.setProperties({title:'Ficharium - Manual de uso',subject:'Guía de fichas y experimentos'});
require('fs').writeFileSync(path.join(__dirname,'..','Manual-Ficharium.pdf'), Buffer.from(doc.output('arraybuffer')));
console.log(`Manual generado: ${count} páginas`);
