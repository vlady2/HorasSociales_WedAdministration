let listaAsignaturas = [];
let modalAsignatura;

document.addEventListener("DOMContentLoaded", async () => {
    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    const rol = obtenerRolAsignatura(token);

    if (rol !== "DIRECTOR" && rol !== "SUBDIRECTOR") {
        window.location.href = "dashboard.html";
        return;
    }

    modalAsignatura = new bootstrap.Modal(
        document.getElementById("modalAsignatura")
    );

    document.getElementById("btnNuevaAsignatura")
        .addEventListener("click", abrirModalNuevaAsignatura);

    document.getElementById("btnActualizar")
        .addEventListener("click", cargarAsignaturas);

    document.getElementById("btnLimpiarFiltros")
        .addEventListener("click", limpiarFiltrosAsignaturas);

    document.getElementById("buscarAsignatura")
        .addEventListener("input", aplicarFiltrosAsignaturas);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltrosAsignaturas);

    document.getElementById("formAsignatura")
        .addEventListener("submit", guardarAsignatura);

    document.getElementById("tablaAsignaturas")
        .addEventListener("click", manejarAccionesAsignaturas);

    await cargarAsignaturas();
});

function obtenerRolAsignatura(token) {
    try {
        const payload = JSON.parse(
            decodeURIComponent(
                atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
                    .split("")
                    .map(letra => "%" + letra.charCodeAt(0).toString(16).padStart(2, "0"))
                    .join("")
            )
        );

        return payload.rolNombre || "";
    } catch (error) {
        console.error("No se pudo obtener el rol:", error);
        return "";
    }
}

function escaparAsignatura(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return caracteres[caracter];
    });
}

function mostrarMensajeAsignatura(texto, tipo = "success") {
    const mensaje = document.getElementById("mensaje");
    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;
}

function mostrarMensajeFormularioAsignatura(texto, tipo = "danger") {
    const mensaje = document.getElementById("mensajeFormulario");
    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;
}

function ocultarMensajeFormularioAsignatura() {
    const mensaje = document.getElementById("mensajeFormulario");
    mensaje.className = "alert d-none";
    mensaje.textContent = "";
}

async function cargarAsignaturas() {
    const tabla = document.getElementById("tablaAsignaturas");

    tabla.innerHTML = `
        <tr>
            <td colspan="5" class="text-center text-muted">Cargando asignaturas...</td>
        </tr>
    `;

    document.getElementById("mensaje").className = "alert d-none";

    try {
        const respuesta = await solicitudAutenticada("/asignaturas");

        if (!respuesta.ok) {
            throw new Error("No fue posible obtener el catálogo de asignaturas.");
        }

        listaAsignaturas = await respuesta.json();
        aplicarFiltrosAsignaturas();

    } catch (error) {
        console.error("Error al cargar asignaturas:", error);
        mostrarMensajeAsignatura(error.message, "danger");

        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    No fue posible cargar las asignaturas.
                </td>
            </tr>
        `;
    }
}

function aplicarFiltrosAsignaturas() {
    const busqueda = document.getElementById("buscarAsignatura")
        .value.toLowerCase().trim();

    const estado = document.getElementById("filtroEstado").value;

    const resultado = listaAsignaturas.filter(asignatura => {
        const coincideBusqueda =
            (asignatura.nombre || "").toLowerCase().includes(busqueda) ||
            (asignatura.codigo || "").toLowerCase().includes(busqueda) ||
            (asignatura.descripcion || "").toLowerCase().includes(busqueda);

        let coincideEstado = true;

        if (estado === "ACTIVAS") {
            coincideEstado = asignatura.activa === true;
        } else if (estado === "INACTIVAS") {
            coincideEstado = asignatura.activa === false;
        }

        return coincideBusqueda && coincideEstado;
    });

    mostrarAsignaturas(resultado);
}

function limpiarFiltrosAsignaturas() {
    document.getElementById("buscarAsignatura").value = "";
    document.getElementById("filtroEstado").value = "TODOS";
    aplicarFiltrosAsignaturas();
}

function mostrarAsignaturas(asignaturas) {
    const tabla = document.getElementById("tablaAsignaturas");
    tabla.innerHTML = "";

    document.getElementById("totalAsignaturas").textContent = asignaturas.length;

    if (asignaturas.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted">
                    No se encontraron asignaturas.
                </td>
            </tr>
        `;
        return;
    }

    asignaturas.forEach(asignatura => {
        const fila = document.createElement("tr");

        const estado = asignatura.activa
            ? '<span class="badge bg-success">Activa</span>'
            : '<span class="badge bg-secondary">Inactiva</span>';

        const botonEstado = asignatura.activa
            ? `<button class="btn btn-sm btn-outline-danger"
                       data-accion="desactivar" data-id="${asignatura.id}">
                   Desactivar
               </button>`
            : `<button class="btn btn-sm btn-outline-success"
                       data-accion="activar" data-id="${asignatura.id}">
                   Activar
               </button>`;

        fila.innerHTML = `
            <td>${escaparAsignatura(asignatura.nombre)}</td>
            <td>${escaparAsignatura(asignatura.codigo || "—")}</td>
            <td>${escaparAsignatura(asignatura.descripcion || "—")}</td>
            <td>${estado}</td>
            <td class="text-center">
                <div class="d-flex justify-content-center gap-2 flex-wrap">
                    <button class="btn btn-sm btn-outline-primary"
                            data-accion="editar" data-id="${asignatura.id}">
                        Editar
                    </button>
                    ${botonEstado}
                </div>
            </td>
        `;

        tabla.appendChild(fila);
    });
}

function abrirModalNuevaAsignatura() {
    document.getElementById("formAsignatura").reset();
    document.getElementById("asignaturaId").value = "";

    document.getElementById("tituloModalAsignatura").textContent = "Nueva asignatura";
    document.getElementById("btnGuardarAsignatura").textContent = "Guardar asignatura";

    ocultarMensajeFormularioAsignatura();
    modalAsignatura.show();
}

function abrirModalEditarAsignatura(id) {
    const asignatura = listaAsignaturas.find(
        elemento => elemento.id === Number(id)
    );

    if (!asignatura) {
        mostrarMensajeAsignatura("No se encontró la asignatura seleccionada.", "danger");
        return;
    }

    if (!asignatura.activa) {
        mostrarMensajeAsignatura(
            "No puedes editar una asignatura inactiva. Primero debes activarla.",
            "warning"
        );
        return;
    }

    document.getElementById("formAsignatura").reset();
    document.getElementById("asignaturaId").value = asignatura.id;
    document.getElementById("nombreAsignatura").value = asignatura.nombre || "";
    document.getElementById("codigoAsignatura").value = asignatura.codigo || "";
    document.getElementById("descripcionAsignatura").value = asignatura.descripcion || "";

    document.getElementById("tituloModalAsignatura").textContent = "Editar asignatura";
    document.getElementById("btnGuardarAsignatura").textContent = "Actualizar asignatura";

    ocultarMensajeFormularioAsignatura();
    modalAsignatura.show();
}

async function guardarAsignatura(evento) {
    evento.preventDefault();

    const id = document.getElementById("asignaturaId").value;
    const nombre = document.getElementById("nombreAsignatura").value.trim();
    const codigo = document.getElementById("codigoAsignatura").value.trim();
    const descripcion = document.getElementById("descripcionAsignatura").value.trim();
    const boton = document.getElementById("btnGuardarAsignatura");

    if (!nombre) {
        mostrarMensajeFormularioAsignatura("Debes escribir el nombre de la asignatura.");
        return;
    }

    const solicitud = {
        nombre: nombre,
        codigo: codigo || null,
        descripcion: descripcion || null
    };

    const esEdicion = id !== "";
    const endpoint = esEdicion ? `/asignaturas/${id}` : "/asignaturas";
    const metodo = esEdicion ? "PUT" : "POST";

    boton.disabled = true;
    boton.textContent = esEdicion ? "Actualizando..." : "Guardando...";

    try {
        const respuesta = await solicitudAutenticada(endpoint, {
            method: metodo,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(solicitud)
        });

        if (!respuesta.ok) {
            const error = await respuesta.json().catch(() => null);
            throw new Error(
                error?.mensaje ||
                error?.message ||
                "No fue posible guardar la asignatura."
            );
        }

        modalAsignatura.hide();

        mostrarMensajeAsignatura(
            esEdicion
                ? "La asignatura se actualizó correctamente."
                : "La asignatura se registró correctamente.",
            "success"
        );

        await cargarAsignaturas();

    } catch (error) {
        console.error("Error al guardar asignatura:", error);
        mostrarMensajeFormularioAsignatura(error.message);
    } finally {
        boton.disabled = false;
        boton.textContent = esEdicion ? "Actualizar asignatura" : "Guardar asignatura";
    }
}

async function manejarAccionesAsignaturas(evento) {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;

    const accion = boton.dataset.accion;
    const id = boton.dataset.id;

    if (accion === "editar") {
        abrirModalEditarAsignatura(id);
        return;
    }

    if (accion === "desactivar" || accion === "activar") {
        await cambiarEstadoAsignatura(id, accion);
    }
}

async function cambiarEstadoAsignatura(id, accion) {
    const endpoint = `/asignaturas/${id}/${accion}`;

    try {
        const respuesta = await solicitudAutenticada(endpoint, {
            method: "PATCH"
        });

        if (!respuesta.ok) {
            const error = await respuesta.json().catch(() => null);
            throw new Error(
                error?.mensaje ||
                error?.message ||
                "No fue posible cambiar el estado de la asignatura."
            );
        }

        mostrarMensajeAsignatura(
            accion === "activar"
                ? "La asignatura se activó correctamente."
                : "La asignatura se desactivó correctamente.",
            "success"
        );

        await cargarAsignaturas();

    } catch (error) {
        console.error("Error al cambiar estado:", error);
        mostrarMensajeAsignatura(error.message, "danger");
    }
}
