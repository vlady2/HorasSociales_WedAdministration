let listaOfertas = [];
let listaAsignaturasOferta = [];
let listaSeccionesOferta = [];
let listaPeriodosOferta = [];
let modalOferta;

document.addEventListener("DOMContentLoaded", async () => {
    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    const rol = obtenerRolOferta(token);

    if (!["DIRECTOR", "SUBDIRECTOR"].includes(rol)) {
        window.location.href = "dashboard.html";
        return;
    }

    modalOferta = new bootstrap.Modal(
        document.getElementById("modalOferta")
    );

    document.getElementById("btnNuevaOferta")
        .addEventListener("click", abrirModalNuevaOferta);

    document.getElementById("btnActualizar")
        .addEventListener("click", cargarDatosOfertas);

    document.getElementById("btnLimpiarFiltros")
        .addEventListener("click", limpiarFiltrosOfertas);

    document.getElementById("buscarOferta")
        .addEventListener("input", aplicarFiltrosOfertas);

    document.getElementById("filtroPeriodo")
        .addEventListener("change", aplicarFiltrosOfertas);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltrosOfertas);

    document.getElementById("formOferta")
        .addEventListener("submit", guardarOferta);

    document.getElementById("tablaOfertas")
        .addEventListener("click", manejarAccionesOfertas);

    await cargarDatosOfertas();
});

function obtenerRolOferta(token) {
    try {
        const payload = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const contenido = decodeURIComponent(
            atob(payload).split("").map(letra =>
                "%" + letra.charCodeAt(0).toString(16).padStart(2, "0")
            ).join("")
        );

        return JSON.parse(contenido).rolNombre;
    } catch (error) {
        console.error("No se pudo obtener el rol:", error);
        return null;
    }
}

function escaparOferta(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

async function obtenerErrorOferta(respuesta) {
    try {
        const datos = await respuesta.json();
        return datos.mensaje || datos.message || datos.error ||
            "Ocurrió un error al procesar la solicitud.";
    } catch {
        return "Ocurrió un error al procesar la solicitud.";
    }
}

function mostrarMensajeOferta(texto, tipo = "success") {
    const mensaje = document.getElementById("mensaje");
    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;
}

function mostrarErrorFormularioOferta(texto, tipo = "danger") {
    const mensaje = document.getElementById("mensajeFormulario");
    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;
}

function ocultarMensajeFormularioOferta() {
    const mensaje = document.getElementById("mensajeFormulario");
    mensaje.className = "alert d-none";
    mensaje.textContent = "";
}

async function cargarDatosOfertas() {
    const tabla = document.getElementById("tablaOfertas");

    tabla.innerHTML = `
        <tr>
            <td colspan="6" class="text-center text-muted">
                Cargando información...
            </td>
        </tr>
    `;

    document.getElementById("mensaje").className = "alert d-none";

    try {
        const [respuestaOfertas, respuestaAsignaturas, respuestaSecciones, respuestaPeriodos] =
            await Promise.all([
                solicitudAutenticada("/OfertasAsignatura"),
                solicitudAutenticada("/asignaturas"),
                solicitudAutenticada("/secciones"),
                solicitudAutenticada("/periodosEscolar")
            ]);

        if (!respuestaOfertas.ok) {
            throw new Error(await obtenerErrorOferta(respuestaOfertas));
        }
        if (!respuestaAsignaturas.ok) {
            throw new Error(await obtenerErrorOferta(respuestaAsignaturas));
        }
        if (!respuestaSecciones.ok) {
            throw new Error(await obtenerErrorOferta(respuestaSecciones));
        }
        if (!respuestaPeriodos.ok) {
            throw new Error(await obtenerErrorOferta(respuestaPeriodos));
        }

        listaOfertas = await respuestaOfertas.json();
        listaAsignaturasOferta = await respuestaAsignaturas.json();
        listaSeccionesOferta = await respuestaSecciones.json();
        listaPeriodosOferta = await respuestaPeriodos.json();

        cargarSelectoresOferta();
        aplicarFiltrosOfertas();

    } catch (error) {
        console.error("Error al cargar ofertas:", error);

        mostrarMensajeOferta(error.message, "danger");

        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${escaparOferta(error.message)}
                </td>
            </tr>
        `;
    }
}

function obtenerTextoSeccionOferta(seccion) {
    if (!seccion) return "Sección no encontrada";

    const grado = seccion.grado || "";
    const nombre = (seccion.nombre || "").trim();
    const nivel = seccion.nivelEducativo || "";

    let identificacion = grado;

    if (nombre) {
        identificacion += identificacion ? ` - ${nombre}` : nombre;
    }

    if (nivel) {
        identificacion += identificacion ? ` (${nivel})` : nivel;
    }

    return identificacion || `Sección ${seccion.id}`;
}

function cargarSelectoresOferta() {
    const asignaturasActivas = listaAsignaturasOferta.filter(
        asignatura => asignatura.activa === true
    );

    const seccionesActivas = listaSeccionesOferta.filter(
        seccion => seccion.activo === true
    );

    const periodosActivos = listaPeriodosOferta.filter(
        periodo => periodo.activo === true
    );

    document.getElementById("asignaturaId").innerHTML = `
        <option value="">Seleccione una asignatura</option>
        ${asignaturasActivas.map(asignatura => `
            <option value="${escaparOferta(asignatura.id)}">
                ${escaparOferta(asignatura.nombre)}
            </option>
        `).join("")}
    `;

    document.getElementById("seccionId").innerHTML = `
        <option value="">Seleccione una sección</option>
        ${seccionesActivas.map(seccion => `
            <option value="${escaparOferta(seccion.id)}">
                ${escaparOferta(obtenerTextoSeccionOferta(seccion))}
            </option>
        `).join("")}
    `;

    document.getElementById("periodoId").innerHTML = `
        <option value="">Seleccione un período escolar</option>
        ${periodosActivos.map(periodo => `
            <option value="${escaparOferta(periodo.id)}">
                ${escaparOferta(periodo.nombre)}
            </option>
        `).join("")}
    `;

    const filtro = document.getElementById("filtroPeriodo");
    const valorActual = filtro.value;

    filtro.innerHTML = `
        <option value="">Todos los períodos</option>
        ${listaPeriodosOferta.map(periodo => `
            <option value="${escaparOferta(periodo.id)}">
                ${escaparOferta(periodo.nombre)}
            </option>
        `).join("")}
    `;

    filtro.value = valorActual;
}

function obtenerDatosRelacionadosOferta(oferta) {
    const asignatura = listaAsignaturasOferta.find(
        item => Number(item.id) === Number(oferta.asignaturaId)
    );

    const seccion = listaSeccionesOferta.find(
        item => Number(item.id) === Number(oferta.seccionId)
    );

    const periodo = listaPeriodosOferta.find(
        item => Number(item.id) === Number(oferta.periodoId)
    );

    return {
        asignatura: asignatura?.nombre || oferta.asignatura || "Asignatura no encontrada",
        seccion: obtenerTextoSeccionOferta(seccion) ||
            oferta.seccion || "Sección no encontrada",
        nivel: seccion?.nivelEducativo || "—",
        periodo: periodo?.nombre || `Período ${oferta.periodoId}`
    };
}

function aplicarFiltrosOfertas() {
    const busqueda = document.getElementById("buscarOferta")
        .value.trim().toLowerCase();

    const periodoId = document.getElementById("filtroPeriodo").value;
    const estado = document.getElementById("filtroEstado").value;

    const filtradas = listaOfertas.filter(oferta => {
        const datos = obtenerDatosRelacionadosOferta(oferta);

        const coincideTexto = [
            datos.asignatura,
            datos.seccion,
            datos.nivel,
            datos.periodo
        ].some(valor => String(valor).toLowerCase().includes(busqueda));

        const coincidePeriodo =
            !periodoId || String(oferta.periodoId) === periodoId;

        let coincideEstado = true;

        if (estado === "ACTIVAS") {
            coincideEstado = oferta.activa === true;
        } else if (estado === "INACTIVAS") {
            coincideEstado = oferta.activa === false;
        }

        return coincideTexto && coincidePeriodo && coincideEstado;
    });

    mostrarOfertas(filtradas);
}

function limpiarFiltrosOfertas() {
    document.getElementById("buscarOferta").value = "";
    document.getElementById("filtroPeriodo").value = "";
    document.getElementById("filtroEstado").value = "TODOS";
    aplicarFiltrosOfertas();
}

function mostrarOfertas(ofertas) {
    const tabla = document.getElementById("tablaOfertas");
    document.getElementById("totalOfertas").textContent = ofertas.length;

    if (ofertas.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted">
                    No se encontraron ofertas de asignaturas.
                </td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = ofertas.map(oferta => {
        const datos = obtenerDatosRelacionadosOferta(oferta);

        const estado = oferta.activa
            ? '<span class="badge bg-success">Activa</span>'
            : '<span class="badge bg-secondary">Inactiva</span>';

        const botonEstado = oferta.activa
            ? `<button class="btn btn-sm btn-outline-danger"
                       data-accion="desactivar" data-id="${escaparOferta(oferta.id)}">
                   Desactivar
               </button>`
            : `<button class="btn btn-sm btn-outline-success"
                       data-accion="activar" data-id="${escaparOferta(oferta.id)}">
                   Activar
               </button>`;

        const botonEditar = oferta.activa
            ? `<button class="btn btn-sm btn-outline-primary"
                       data-accion="editar" data-id="${escaparOferta(oferta.id)}">
                   Editar
               </button>`
            : "";

        return `
            <tr>
                <td>${escaparOferta(datos.asignatura)}</td>
                <td>${escaparOferta(datos.nivel)}</td>
                <td>${escaparOferta(datos.seccion)}</td>
                <td>${escaparOferta(datos.periodo)}</td>
                <td>${estado}</td>
                <td class="text-center">
                    <div class="d-flex justify-content-center gap-2 flex-wrap">
                        ${botonEditar}
                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function abrirModalNuevaOferta() {
    document.getElementById("formOferta").reset();
    document.getElementById("ofertaId").value = "";

    document.getElementById("tituloModalOferta").textContent =
        "Nueva oferta de asignatura";

    document.getElementById("btnGuardarOferta").textContent = "Guardar oferta";

    ocultarMensajeFormularioOferta();

    const hayAsignaturas = listaAsignaturasOferta.some(item => item.activa === true);
    const haySecciones = listaSeccionesOferta.some(item => item.activo === true);
    const hayPeriodos = listaPeriodosOferta.some(item => item.activo === true);

    if (!hayAsignaturas || !haySecciones || !hayPeriodos) {
        mostrarErrorFormularioOferta(
            "Para registrar una oferta necesitas al menos una asignatura activa, una sección activa y un período escolar activo.",
            "warning"
        );
    }

    modalOferta.show();
}

function abrirModalEditarOferta(id) {
    const oferta = listaOfertas.find(
        item => Number(item.id) === Number(id)
    );

    if (!oferta) {
        mostrarMensajeOferta("No se encontró la oferta seleccionada.", "danger");
        return;
    }

    if (!oferta.activa) {
        mostrarMensajeOferta(
            "Para editar una oferta, primero debes activarla.",
            "warning"
        );
        return;
    }

    document.getElementById("formOferta").reset();
    document.getElementById("ofertaId").value = oferta.id;

    cargarSelectoresOferta();

    document.getElementById("asignaturaId").value = oferta.asignaturaId;
    document.getElementById("seccionId").value = oferta.seccionId;
    document.getElementById("periodoId").value = oferta.periodoId;

    document.getElementById("tituloModalOferta").textContent =
        "Editar oferta de asignatura";

    document.getElementById("btnGuardarOferta").textContent =
        "Actualizar oferta";

    ocultarMensajeFormularioOferta();
    modalOferta.show();
}

async function guardarOferta(evento) {
    evento.preventDefault();

    const id = document.getElementById("ofertaId").value;
    const asignaturaId = document.getElementById("asignaturaId").value;
    const seccionId = document.getElementById("seccionId").value;
    const periodoId = document.getElementById("periodoId").value;
    const boton = document.getElementById("btnGuardarOferta");

    if (!asignaturaId || !seccionId || !periodoId) {
        mostrarErrorFormularioOferta(
            "Debes seleccionar una asignatura, una sección y un período escolar."
        );
        return;
    }

    const solicitud = {
        asignaturaId: Number(asignaturaId),
        seccionId: Number(seccionId),
        periodoId: Number(periodoId)
    };

    const esEdicion = id !== "";
    const endpoint = esEdicion
        ? `/OfertasAsignatura/${id}`
        : "/OfertasAsignatura";

    boton.disabled = true;
    boton.textContent = esEdicion ? "Actualizando..." : "Guardando...";

    try {
        const respuesta = await solicitudAutenticada(endpoint, {
            method: esEdicion ? "PUT" : "POST",
            body: JSON.stringify(solicitud)
        });

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorOferta(respuesta));
        }

        modalOferta.hide();

        mostrarMensajeOferta(
            esEdicion
                ? "La oferta se actualizó correctamente."
                : "La oferta se registró correctamente.",
            "success"
        );

        await cargarDatosOfertas();

    } catch (error) {
        console.error("Error al guardar oferta:", error);
        mostrarErrorFormularioOferta(error.message);
    } finally {
        boton.disabled = false;
        boton.textContent = esEdicion ? "Actualizar oferta" : "Guardar oferta";
    }
}

async function manejarAccionesOfertas(evento) {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;

    const accion = boton.dataset.accion;
    const id = boton.dataset.id;

    if (accion === "editar") {
        abrirModalEditarOferta(id);
        return;
    }

    if (accion === "activar" || accion === "desactivar") {
        await cambiarEstadoOferta(id, accion);
    }
}

async function cambiarEstadoOferta(id, accion) {
    try {
        const respuesta = await solicitudAutenticada(
            `/OfertasAsignatura/${id}/${accion}`,
            { method: "PATCH" }
        );

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorOferta(respuesta));
        }

        mostrarMensajeOferta(
            accion === "activar"
                ? "La oferta se activó correctamente."
                : "La oferta se desactivó correctamente.",
            "success"
        );

        await cargarDatosOfertas();

    } catch (error) {
        console.error("Error al cambiar estado de oferta:", error);
        mostrarMensajeOferta(error.message, "danger");
    }
}
