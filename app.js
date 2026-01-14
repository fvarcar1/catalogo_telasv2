// =====================================
// DATOS INICIALES
// =====================================
let colores = ["verde","rojo","azul","amarillo","blanco","negro","otro"];
let patrones = ["liso","lunares","rayas"];

let telas = JSON.parse(localStorage.getItem("telas")) || [];
let telasFiltradas = telas;
let catalogoPersonalizado = []; // CATALOGO FINAL

// =====================================
// INICIALIZAR FILTROS
// =====================================
function actualizarFiltros() {
    const selColor = document.getElementById("filtroColor");
    selColor.innerHTML = `<option value="">🎨 Todos los colores</option>`;
    colores.forEach(c => selColor.innerHTML += `<option value="${c}">${c}</option>`);

    const selPatron = document.getElementById("filtroPatron");
    selPatron.innerHTML = `<option value="">🧶 Todos los patrones</option>`;
    patrones.forEach(p => selPatron.innerHTML += `<option value="${p}">${p}</option>`);
}
actualizarFiltros();

// =====================================
// AÑADIR NUEVO COLOR / PATRÓN
// =====================================
function añadirColor() {
    const nuevo = prompt("Introduce el nuevo color:");
    if(nuevo && !colores.includes(nuevo.toLowerCase())) {
        colores.push(nuevo.toLowerCase());
        actualizarFiltros();
        aplicarFiltros();
    }
}

function añadirPatron() {
    const nuevo = prompt("Introduce el nuevo patrón:");
    if(nuevo && !patrones.includes(nuevo.toLowerCase())) {
        patrones.push(nuevo.toLowerCase());
        actualizarFiltros();
        aplicarFiltros();
    }
}

// =====================================
// GUARDAR VARIAS TELAS
// =====================================
function guardarVariasTelas() {
    const input = document.getElementById("fotos");
    const estado = document.getElementById("estado");

    if (!input.files.length) {
        alert("⚠ Selecciona al menos una imagen");
        return;
    }

    estado.textContent = "⏳ Añadiendo telas, espera...";
    let procesadas = 0;
    const total = input.files.length;

    Array.from(input.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = () => {
            detectarColor(reader.result, color => {
                detectarPatron(reader.result, patron => {
                    try {
                        const codigo = generarCodigoUnico(color, patron);
                        telas.push({codigo,color,patron,imagen:reader.result});
                    } catch(e) {
                        console.error("Error guardando tela:",e);
                        estado.textContent = "❌ Error al añadir algunas telas";
                    }
                    procesadas++;
                    if(procesadas === total) {
                        localStorage.setItem("telas",JSON.stringify(telas));
                        aplicarFiltros();
                        estado.textContent = "✅ Telas añadidas correctamente";
                        input.value = "";
                        setTimeout(()=>estado.textContent="",2500);
                    }
                });
            });
        };
        reader.onerror = () => { estado.textContent = `❌ Error leyendo: ${file.name}`; }
        reader.readAsDataURL(file);
    });
}

// =====================================
// FUNCION PARA GENERAR CODIGO UNICO
// =====================================
function generarCodigoUnico(color, patron){
    color = color.slice(0,3).toUpperCase();
    patron = patron.slice(0,3).toUpperCase();

    // Busca todos los códigos existentes con mismo color-patron
    let existentes = telas
        .map(t => t.codigo)
        .filter(c => c.startsWith(`${color}-${patron}-`));

    let numero = 1;
    if(existentes.length>0){
        // Saca el número más alto +1
        const numeros = existentes.map(c => parseInt(c.split("-")[2]));
        numero = Math.max(...numeros)+1;
    }

    return `${color}-${patron}-${numero}`;
}

// =====================================
// DETECCION COLOR Y PATRON
// =====================================
function detectarColor(imgSrc, cb){
    const img=new Image();
    img.src=imgSrc;
    img.onload=()=>{
        const c=document.createElement("canvas");
        const ctx=c.getContext("2d");
        c.width=img.width;c.height=img.height;
        ctx.drawImage(img,0,0);
        const d=ctx.getImageData(0,0,c.width,c.height).data;

        let r=0,g=0,b=0;
        for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];}
        r/=d.length/4; g/=d.length/4; b/=d.length/4;

        if(g>r&&g>b) cb("verde");
        else if(r>g&&r>b) cb("rojo");
        else if(b>r&&b>g) cb("azul");
        else if(r>200&&g>200&&b>200) cb("blanco");
        else if(r<50&&g<50&&b<50) cb("negro");
        else cb("otro");
    };
}

function detectarPatron(imgSrc, cb){
    const img=new Image();
    img.src=imgSrc;
    img.onload=()=>{
        const c=document.createElement("canvas");
        const ctx=c.getContext("2d");
        c.width=img.width;c.height=img.height;
        ctx.drawImage(img,0,0);
        const d=ctx.getImageData(0,0,c.width,c.height).data;

        let cambios=0;
        for(let i=0;i<d.length-4;i+=16){
            const diff=Math.abs(d[i]-d[i+4])+Math.abs(d[i+1]-d[i+5])+Math.abs(d[i+2]-d[i+6]);
            if(diff>100) cambios++;
        }

        if(cambios<500) cb("liso");
        else if(cambios<2000) cb("rayas");
        else cb("lunares");
    };
}

// =====================================
// FILTROS
// =====================================
function aplicarFiltros(){
    const color=document.getElementById("filtroColor").value;
    const patron=document.getElementById("filtroPatron").value;
    const codigo=document.getElementById("filtroCodigo").value.toLowerCase();

    telasFiltradas=telas.filter(t =>
        (!color || t.color===color) &&
        (!patron || t.patron===patron) &&
        (!codigo || t.codigo.toLowerCase().includes(codigo))
    );

    mostrarCatalogo();
}

// =====================================
// MOSTRAR CATALOGO
// =====================================
function mostrarCatalogo(){
    const cat=document.getElementById("catalogo");
    cat.innerHTML="";

    telasFiltradas.forEach((t,i)=>{
        cat.innerHTML+=`
        <div class="tela">
            <img src="${t.imagen}">
            <strong>${t.codigo}</strong>

            <select onchange="actualizarColor(${i},this.value)">
                ${colores.map(c=>`<option ${t.color===c?"selected":""}>${c}</option>`)}
            </select>

            <select onchange="actualizarPatron(${i},this.value)">
                ${patrones.map(p=>`<option ${t.patron===p?"selected":""}>${p}</option>`)}
            </select>

            <button onclick="añadirAlCatalogo(${i})">➕ Añadir al catálogo</button>
            <button class="borrar" onclick="borrarTela(${i})">🗑</button>
        </div>`;
    });
}

// =====================================
// ACTUALIZAR COLOR / PATRON Y CÓDIGO DINÁMICO
// =====================================
function actualizarColor(i,nuevoColor){
    telasFiltradas[i].color = nuevoColor;
    telasFiltradas[i].codigo = generarCodigoUnico(telasFiltradas[i].color, telasFiltradas[i].patron);
    guardar();
}

function actualizarPatron(i,nuevoPatron){
    telasFiltradas[i].patron = nuevoPatron;
    telasFiltradas[i].codigo = generarCodigoUnico(telasFiltradas[i].color, telasFiltradas[i].patron);
    guardar();
}

// =====================================
// BORRAR TELAS
// =====================================
function borrarTela(i){
    if(confirm("¿Eliminar esta tela?")){
        telas.splice(telas.indexOf(telasFiltradas[i]),1);
        guardar();
    }
}

function guardar(){
    localStorage.setItem("telas",JSON.stringify(telas));
    actualizarFiltros();
    aplicarFiltros();
}

// =====================================
// AÑADIR AL CATALOGO PERSONALIZADO
// =====================================
function añadirAlCatalogo(i){
    const t = telasFiltradas[i];
    if(!catalogoPersonalizado.includes(t)) catalogoPersonalizado.push(t);
    alert("Añadido al catálogo personalizado");
}

function añadirTodosAlCatalogo(){
    telasFiltradas.forEach(t => {
        if(!catalogoPersonalizado.includes(t)) catalogoPersonalizado.push(t);
    });
    alert("Todos los filtrados añadidos al catálogo personalizado");
}

// =====================================
// POPUP CATALOGO (VISOR MAS PEQUEÑO)
// =====================================
function mostrarPopupCatalogo(){
    const popup=document.getElementById("popupCatalogo");
    const cont=document.getElementById("catalogoPersonalizado");
    cont.innerHTML="";

    if(catalogoPersonalizado.length===0){cont.innerHTML="<p>No hay telas añadidas.</p>";}

    catalogoPersonalizado.forEach(t=>{
        cont.innerHTML+=`
        <div class="tela mini">
            <img src="${t.imagen}">
            <strong>${t.codigo}</strong>
            <p>${t.color} | ${t.patron}</p>
        </div>`;
    });

    popup.style.display="flex";
}

function cerrarPopup(){
    document.getElementById("popupCatalogo").style.display="none";
}

// =====================================
// EXPORTAR PDF DEL CATALOGO PERSONALIZADO
// =====================================
function exportarPDFCatalogo(){
    if(catalogoPersonalizado.length===0){ alert("No hay telas en el catálogo"); return;}
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p','mm','a4');
    const margen=10;
    let y=margen;

    pdf.setFont("helvetica","bold");
    pdf.setFontSize(20);
    pdf.text("🧵 Tejidos Fali y Conchi",margen,y); y+=8;
    pdf.setFont("helvetica","normal");
    pdf.setFontSize(11);
    pdf.text("Calle Madrid, 67 - 41300 San José de la Rinconada",margen,y); y+=5;
    pdf.text("Tel: 625 865 470",margen,y); y+=10;

    const anchoImg=40;
    const altoImg=40;
    const gapX=50;
    const gapY=50;
    let x=margen;

    catalogoPersonalizado.forEach((t,i)=>{
        if(y+altoImg>280){pdf.addPage(); y=margen; x=margen;}
        if(x+anchoImg>170){x=margen; y+=gapY;}

        pdf.setFontSize(10);
        pdf.text(t.codigo,x,y-2);
        pdf.text(`Color: ${t.color}`,x,y+altoImg-5);
        pdf.text(`Patrón: ${t.patron}`,x,y+altoImg);

        pdf.addImage(t.imagen,"JPEG",x,y,anchoImg,altoImg);

        x+=gapX;
    });

    pdf.save("catalogo_tejidos_fali_y_conchi.pdf");
}

// =====================================
// INICIO
// =====================================
aplicarFiltros();


