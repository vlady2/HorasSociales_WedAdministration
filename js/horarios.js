
const API_HORARIOS = "/horariosClase";

let horarios = [];
let secciones = [];
let periodos = [];
let ofertas = [];

let modalHorario;

// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const token = obtenerToken();

    if (!token) {
        window.location.href = "../index.html";
        return;
    }

    const rolNombre = obtenerRolNombre(token);

    if (rolNombre !== "DIRECTOR" && rolNombre !== "SUBDIRECTOR") {
        window.location.href = "dashboard.html";
        return;
    }

    const usuario = obtenerUsuario();

    if (usuario) {
        document.getElementById("nombreUsuario").textContent =
            usuario.nombreCompleto || usuario.nombres || usuario.correo || "";

        document.getElementById("rolUsuario").textContent = rolNombre;
    }

    modalHorario = new bootstrap.Modal(
        document.getElementById("modalHorario")
    );

    configurarEventos();

    cargarDatosIniciales();
});

function configurarEventos() {

    document.getElementById("btnNuevoHorario")
        .addEventListener("click", abrirNuevoHorario);

    document.getElementById("btnActualizar")
        .addEventListener("click", cargarHorarios);

    document.getElementById("buscarHorario")
        .addEventListener("input", aplicarFiltros);

    document.getElementById("filtroDia")
        .addEventListener("change", aplicarFiltros);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltros);

    document.getElementById("btnLimpiarFiltros")
        .addEventListener("click", limpiarFiltros);

    document.getElementById("formHorario")
        .addEventListener("submit", guardarHorario);

    document.getElementById("tipoSesion")
        .addEventListener("change", cambiarTipoSesion);

    document.getElementById("seccionId")
        .addEventListener("change", cargarOfertasDisponibles);

    document.getElementById("periodoId")
        .addEventListener("change", cargarOfertasDisponibles);
}

async function cargarDatosIniciales() {

    // Cargar secciones
    try {
        const respuesta = await solicitudAutenticada("/secciones");

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        secciones = await respuesta.json();

        if (!Array.isArray(secciones)) {
            throw new Error("La API de secciones no devolvió una lista.");
        }

        cargarSecciones();

    } catch (error) {
        console.error("Error cargando secciones:", error);
        mostrarMensaje(
            "No fue posible cargar las secciones: " + error.message,
            "danger"
        );
    }

    // Cargar períodos escolares
    try {
        const respuesta = await solicitudAutenticada("/periodosEscolar");

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        periodos = await respuesta.json();

        if (!Array.isArray(periodos)) {
            throw new Error("La API de períodos no devolvió una lista.");
        }

        cargarPeriodos();

    } catch (error) {
        console.error("Error cargando períodos:", error);
        mostrarMensaje(
            "No fue posible cargar los períodos escolares: " + error.message,
            "danger"
        );
    }

    // Cargar ofertas de asignaturas
    try {
        const respuesta = await solicitudAutenticada("/OfertasAsignatura");

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        ofertas = await respuesta.json();

        if (!Array.isArray(ofertas)) {
            throw new Error("La API de ofertas no devolvió una lista.");
        }

    } catch (error) {
        console.error("Error cargando ofertas:", error);
        mostrarMensaje(
            "No fue posible cargar las ofertas de asignaturas: " + error.message,
            "danger"
        );
    }

    // Cargar horarios aunque algún catálogo haya fallado
    await cargarHorarios();
}

async function cargarHorarios() {

    try {
        const respuesta = await solicitudAutenticada(API_HORARIOS);

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        horarios = await respuesta.json();

        aplicarFiltros();

    } catch (error) {
        mostrarMensaje(error.message || "No fue posible cargar los horarios.", "danger");

        document.getElementById("tablaHorarios").innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    No fue posible cargar los horarios.
                </td>
            </tr>`;
    }
}

function cargarSecciones() {

    const select = document.getElementById("seccionId");

    select.innerHTML = '<option value="">Seleccione una sección</option>';

    console.log("Secciones recibidas:", secciones);

    console.log("Estado de las secciones:", secciones.map(s => ({
        id: s.id,
        nombre: s.nombre,
        grado: s.grado,
        activo: s.activo,
        tipoActivo: typeof s.activo
    })));

    secciones
        .filter(seccion => seccion.activo === true)
        .forEach(seccion => {

            const opcion = document.createElement("option");

            opcion.value = seccion.id;

            opcion.textContent =
                `${seccion.grado || ""} ${seccion.nombre || ""}`.trim();

            select.appendChild(opcion);
        });

    console.log("Opciones de sección cargadas:", select.options.length);
}

function cargarPeriodos() {

    const select = document.getElementById("periodoId");

    select.innerHTML = '<option value="">Seleccione un período</option>';

    console.log("Períodos recibidos:", periodos);

    console.log("Estado de los períodos:", periodos.map(p => ({
        id: p.id,
        nombre: p.nombre,
        fechaInicio: p.fechaInicio,
        fechaFin: p.fechaFin,
        activo: p.activo,
        tipoActivo: typeof p.activo
    })));

    const hoy = obtenerFechaLocal();

    const periodosDisponibles = periodos
        .filter(periodo =>
            periodo.activo === true &&
            periodo.fechaInicio &&
            periodo.fechaFin &&
            periodo.fechaFin >= hoy
        )
        .sort((a, b) =>
            a.fechaInicio.localeCompare(b.fechaInicio)
        );

    const periodoSeleccionado = periodosDisponibles[0];

    if (!periodoSeleccionado) {

        select.innerHTML =
            '<option value="">No hay períodos disponibles</option>';

        return;
    }

    const opcion = document.createElement("option");

    opcion.value = periodoSeleccionado.id;
    opcion.textContent = periodoSeleccionado.nombre;

    select.appendChild(opcion);

    console.log("Período cargado:", periodoSeleccionado);
}

function cambiarTipoSesion() {

    const tipo = document.getElementById("tipoSesion").value;
    const contenedor = document.getElementById("contenedorOferta");
    const selectOferta = document.getElementById("ofertaId");

    if (tipo === "ASIGNATURA") {

        contenedor.style.display = "block";
        selectOferta.required = true;

        cargarOfertasDisponibles();

    } else {

        contenedor.style.display = "none";
        selectOferta.required = false;
        selectOferta.value = "";
        selectOferta.innerHTML =
            '<option value="">No aplica</option>';
    }
}

function cargarOfertasDisponibles() {

    const tipo = document.getElementById("tipoSesion").value;

    if (tipo !== "ASIGNATURA") {
        return;
    }

    const seccionId = document.getElementById("seccionId").value;
    const periodoId = document.getElementById("periodoId").value;
    const select = document.getElementById("ofertaId");

    select.innerHTML =
        '<option value="">Seleccione una asignatura</option>';

    if (!seccionId || !periodoId) {
        return;
    }

    const ofertasDisponibles = ofertas.filter(oferta =>
        oferta.activa === true &&
        String(oferta.seccionId) === String(seccionId) &&
        String(oferta.periodoId) === String(periodoId)
    );

    ofertasDisponibles.forEach(oferta => {

        const opcion = document.createElement("option");
        opcion.value = oferta.id;
        opcion.textContent = oferta.asignatura;

        select.appendChild(opcion);
    });

    if (ofertasDisponibles.length === 0) {

        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.textContent = "No hay asignaturas activas para esta selección";
        opcion.disabled = true;

        select.appendChild(opcion);
    }
    console.log("Respuesta de ofertas:", respuesta);
}

function abrirNuevoHorario() {

    document.getElementById("formHorario").reset();
    document.getElementById("horarioId").value = "";

    document.getElementById("tituloModal").textContent = "Nuevo horario";
    document.getElementById("btnGuardar").textContent = "Guardar horario";

    document.getElementById("contenedorOferta").style.display = "none";
    document.getElementById("ofertaId").required = false;
    document.getElementById("ofertaId").innerHTML =
        '<option value="">Seleccione una asignatura</option>';

    limpiarMensajeFormulario();

    modalHorario.show();
}

function editarHorario(id) {

    const horario = horarios.find(
        item => String(item.id) === String(id)
    );

    if (!horario) {
        mostrarMensaje(
            "No se encontró el horario seleccionado.",
            "danger"
        );
        return;
    }

    document.getElementById("formHorario").reset();

    document.getElementById("horarioId").value = horario.id;

    // Seleccionar sección y período
    document.getElementById("seccionId").value =
        String(horario.seccionId);

    document.getElementById("periodoId").value =
        String(horario.periodoId);

    // Seleccionar tipo de sesión
    document.getElementById("tipoSesion").value =
        horario.tipoSesion;

    document.getElementById("diaSemana").value =
        horario.diaSemana;

    document.getElementById("horaInicio").value =
        formatearHora(horario.horaInicio);

    document.getElementById("horaFin").value =
        formatearHora(horario.horaFin);

    document.getElementById("tituloModal").textContent =
        "Editar horario";

    document.getElementById("btnGuardar").textContent =
        "Actualizar horario";

    // Mostrar u ocultar el selector de asignaturas
    cambiarTipoSesion();

    // Si es una sesión por asignatura, seleccionar su oferta
    if (horario.tipoSesion === "ASIGNATURA") {

        cargarOfertasDisponibles();

        document.getElementById("ofertaId").value =
            String(horario.ofertaId);
    }

    limpiarMensajeFormulario();

    modalHorario.show();
}

async function guardarHorario(evento) {

    evento.preventDefault();

    const id = document.getElementById("horarioId").value;
    const tipoSesion = document.getElementById("tipoSesion").value;

    const horaInicio = document.getElementById("horaInicio").value;
    const horaFin = document.getElementById("horaFin").value;

    if (horaFin <= horaInicio) {
        mostrarMensajeFormulario(
            "La hora de finalización debe ser posterior a la hora de inicio.",
            "danger"
        );
        return;
    }

    const solicitud = {
        seccionId: Number(document.getElementById("seccionId").value),
        periodoId: Number(document.getElementById("periodoId").value),
        ofertaId: tipoSesion === "ASIGNATURA"
            ? Number(document.getElementById("ofertaId").value)
            : null,
        tipoSesion: tipoSesion,
        diaSemana: Number(document.getElementById("diaSemana").value),
        horaInicio: horaInicio,
        horaFin: horaFin
    };

    if (tipoSesion === "ASIGNATURA" && !solicitud.ofertaId) {
        mostrarMensajeFormulario(
            "Debe seleccionar una oferta de asignatura.",
            "danger"
        );
        return;
    }

    const boton = document.getElementById("btnGuardar");
    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const url = id
            ? `${API_HORARIOS}/${id}`
            : API_HORARIOS;

        const metodo = id ? "PUT" : "POST";

        const respuesta = await solicitudAutenticada(url, {
            method: metodo,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(solicitud)
        });

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        modalHorario.hide();

        mostrarMensaje(
            id
                ? "El horario se actualizó correctamente."
                : "El horario se registró correctamente.",
            "success"
        );

        await cargarHorarios();

    } catch (error) {

        mostrarMensajeFormulario(
            error.message || "No fue posible guardar el horario.",
            "danger"
        );

    } finally {

        boton.disabled = false;
        boton.textContent = id ? "Actualizar horario" : "Guardar horario";
    }
}

async function cambiarEstadoHorario(id, activar) {

    const accion = activar ? "activar" : "desactivar";

    const confirmar = confirm(
        `¿Estás seguro de que deseas ${accion} este horario?`
    );

    if (!confirmar) {
        return;
    }

    try {

        const respuesta = await solicitudAutenticada(
            `${API_HORARIOS}/${id}/${accion}`,
            {
                method: "PATCH"
            }
        );

        if (!respuesta.ok) {
            throw new Error(await obtenerMensajeError(respuesta));
        }

        mostrarMensaje(
            activar
                ? "El horario se activó correctamente."
                : "El horario se desactivó correctamente.",
            "success"
        );

        await cargarHorarios();

    } catch (error) {

        mostrarMensaje(
            error.message || "No fue posible cambiar el estado del horario.",
            "danger"
        );
    }
}

function aplicarFiltros() {

    const busqueda = document.getElementById("buscarHorario")
        .value.toLowerCase().trim();

    const dia = document.getElementById("filtroDia").value;
    const estado = document.getElementById("filtroEstado").value;

    const filtrados = horarios.filter(horario => {

        const texto =
            `${horario.seccion || ""} ${horario.periodo || ""} ` +
            `${horario.asignatura || ""} ${horario.tipoSesion || ""}`;

        const coincideBusqueda = texto.toLowerCase().includes(busqueda);

        const coincideDia =
            !dia || String(horario.diaSemana) === dia;

        const coincideEstado =
            estado === "" || String(horario.activo) === estado;

        return coincideBusqueda && coincideDia && coincideEstado;
    });

    mostrarHorarios(filtrados);
}

function mostrarHorarios(lista) {

    const tabla = document.getElementById("tablaHorarios");

    document.getElementById("totalHorarios").textContent = lista.length;

    if (lista.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted">
                    No se encontraron horarios.
                </td>
            </tr>`;

        return;
    }

    tabla.innerHTML = "";

    lista.forEach(horario => {

        const fila = document.createElement("tr");

        const estado = horario.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';

        const tipo = horario.tipoSesion === "SECCION"
            ? "Sección"
            : "Asignatura";

        const asignatura = horario.asignatura || "No aplica";

        const accionEstado = horario.activo
            ? `<button class="btn btn-sm btn-outline-danger"
                       onclick="cambiarEstadoHorario(${horario.id}, false)">
                   Desactivar
               </button>`
            : `<button class="btn btn-sm btn-outline-success"
                       onclick="cambiarEstadoHorario(${horario.id}, true)">
                   Activar
               </button>`;

        fila.innerHTML = `
            <td>${escaparHTML(horario.seccion || "")}</td>
            <td>${escaparHTML(horario.periodo || "")}</td>
            <td>${tipo}</td>
            <td>${escaparHTML(asignatura)}</td>
            <td>${obtenerNombreDia(horario.diaSemana)}</td>
            <td>${formatearHora(horario.horaInicio)}</td>
            <td>${formatearHora(horario.horaFin)}</td>
            <td>${estado}</td>
            <td>
                <div class="d-flex gap-1 flex-wrap">
                    <button class="btn btn-sm btn-outline-primary"
                            onclick="editarHorario(${horario.id})">
                        Editar
                    </button>
                    ${accionEstado}
                </div>
            </td>
        `;

        tabla.appendChild(fila);
    });
}

function obtenerNombreDia(numero) {

    const dias = {
        1: "Lunes",
        2: "Martes",
        3: "Miércoles",
        4: "Jueves",
        5: "Viernes",
        6: "Sábado",
        7: "Domingo"
    };

    return dias[numero] || "No definido";
}

function formatearHora(hora) {

    if (!hora) {
        return "";
    }

    return hora.substring(0, 5);
}

function limpiarFiltros() {

    document.getElementById("buscarHorario").value = "";
    document.getElementById("filtroDia").value = "";
    document.getElementById("filtroEstado").value = "";

    aplicarFiltros();
}

function mostrarMensaje(mensaje, tipo) {

    const contenedor = document.getElementById("mensaje");

    contenedor.className = `alert alert-${tipo}`;
    contenedor.textContent = mensaje;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function mostrarMensajeFormulario(mensaje, tipo) {

    const contenedor = document.getElementById("mensajeFormulario");

    contenedor.className = `alert alert-${tipo}`;
    contenedor.textContent = mensaje;
}

function limpiarMensajeFormulario() {

    const contenedor = document.getElementById("mensajeFormulario");

    contenedor.className = "alert d-none";
    contenedor.textContent = "";
}

async function obtenerMensajeError(respuesta) {

    try {

        const texto = await respuesta.text();

        if (!texto) {
            return "Ocurrió un error al procesar la solicitud.";
        }

        try {

            const datos = JSON.parse(texto);

            return datos.mensaje ||
                datos.message ||
                datos.error ||
                texto;

        } catch {
            return texto;
        }

    } catch {
        return "Ocurrió un error al procesar la solicitud.";
    }
}

function escaparHTML(valor) {

    return String(valor)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function obtenerRolNombre(token) {
    try {
        const partes = token.split(".");

        const datos = JSON.parse(
            atob(partes[1].replace(/-/g, "+").replace(/_/g, "/"))
        );

        return datos.rolNombre;

    } catch (error) {
        console.error("Error al obtener el rol:", error);
        return null;
    }
}
function obtenerFechaLocal() {

    const fecha = new Date();

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}