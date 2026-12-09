
let listaPeriodos = [];

const modalPeriodo = new bootstrap.Modal(
    document.getElementById("modalPeriodo")
);

// VERIFICAR SESIÓN Y PERMISOS
document.addEventListener("DOMContentLoaded", () => {

    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    // Obtener rol desde el JWT, igual que en dashboard.js
    function obtenerRolNombre(token) {

        try {
            const partes = token.split(".");
            const payload = partes[1];

            const base64 = payload
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const contenido = decodeURIComponent(
                atob(base64)
                    .split("")
                    .map(letra =>
                        "%" + letra.charCodeAt(0)
                            .toString(16)
                            .padStart(2, "0")
                    )
                    .join("")
            );

            const datos = JSON.parse(contenido);

            return datos.rolNombre;

        } catch (error) {
            console.error("No se pudo obtener el rol:", error);
            return null;
        }
    }

    const rol = obtenerRolNombre(token);

    if (!["DIRECTOR", "SUBDIRECTOR"].includes(rol)) {
        //alert("No tienes permisos para acceder a esta sección.");
        window.location.href = "dashboard.html";
        return;
    }

    cargarPeriodos();
});

// ESCAPAR CONTENIDO HTML
function escaparPeriodo(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// OBTENER MENSAJE DE ERROR
async function obtenerErrorPeriodo(respuesta) {

    try {
        const datos = await respuesta.json();
        return datos.mensaje || datos.message || "Ocurrió un error.";
    } catch {
        return "Ocurrió un error al procesar la solicitud.";
    }
}

// MOSTRAR MENSAJE GENERAL
function mostrarMensajeGeneral(tipo, mensaje) {

    document.getElementById("mensajeGeneral").innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show">
            ${escaparPeriodo(mensaje)}
            <button type="button" class="btn-close"
                    data-bs-dismiss="alert"></button>
        </div>
    `;
}

// LISTAR PERÍODOS
async function cargarPeriodos() {

    const tabla = document.getElementById("tablaPeriodos");

    tabla.innerHTML = `
        <tr>
            <td colspan="6" class="text-center">Cargando...</td>
        </tr>
    `;

    try {

        const respuesta = await solicitudAutenticada("/periodosEscolar");

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorPeriodo(respuesta));
        }

        listaPeriodos = await respuesta.json();

        aplicarBusquedaPeriodos();

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${escaparPeriodo(error.message)}
                </td>
            </tr>
        `;
    }
}

// MOSTRAR PERÍODOS
function mostrarPeriodos(periodos) {

    const tabla = document.getElementById("tablaPeriodos");

    if (periodos.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No hay períodos escolares registrados.
                </td>
            </tr>
        `;

        return;
    }

    tabla.innerHTML = periodos.map(periodo => {

        const estado = periodo.activo
            ? `<span class="badge bg-success">Activo</span>`
            : `<span class="badge bg-secondary">Inactivo</span>`;

        const botonEstado = periodo.activo
            ? `
                <button class="btn btn-sm btn-outline-danger"
                        data-accion="desactivar"
                        data-id="${escaparPeriodo(periodo.id)}">
                    Desactivar
                </button>
              `
            : `
                <button class="btn btn-sm btn-outline-success"
                        data-accion="activar"
                        data-id="${escaparPeriodo(periodo.id)}">
                    Activar
                </button>
              `;

        return `
            <tr>
                <td>${escaparPeriodo(periodo.nombre)}</td>
                <td>${escaparPeriodo(periodo.fechaInicio)}</td>
                <td>${escaparPeriodo(periodo.fechaFin)}</td>
                <td>${estado}</td>
                <td>
                    <button class="btn btn-sm btn-warning"
                            data-accion="editar"
                            data-id="${escaparPeriodo(periodo.id)}">
                        Editar
                    </button>

                    ${botonEstado}
                </td>
            </tr>
        `;

    }).join("");
}

// BUSCAR PERÍODOS
function aplicarBusquedaPeriodos() {

    const busqueda = document.getElementById("buscarPeriodo")
        .value.toLowerCase().trim();

    const filtrados = listaPeriodos.filter(periodo =>
        periodo.nombre.toLowerCase().includes(busqueda) ||
        (periodo.activo ? "activo" : "inactivo").includes(busqueda)
    );

    mostrarPeriodos(filtrados);
}

// ABRIR MODAL PARA REGISTRAR
function nuevoPeriodo() {

    document.getElementById("formPeriodo").reset();
    document.getElementById("periodoId").value = "";

    document.getElementById("tituloModalPeriodo").textContent =
        "Registrar período escolar";

    document.getElementById("mensajeFormulario").innerHTML = "";

    modalPeriodo.show();
}

// ABRIR MODAL PARA EDITAR
function editarPeriodo(id) {

    const periodo = listaPeriodos.find(
        item => String(item.id) === String(id)
    );

    if (!periodo) {
        alert("No se encontró el período seleccionado.");
        return;
    }

    document.getElementById("periodoId").value = periodo.id;
    document.getElementById("nombrePeriodo").value = periodo.nombre;
    document.getElementById("fechaInicio").value = periodo.fechaInicio;
    document.getElementById("fechaFin").value = periodo.fechaFin;

    document.getElementById("tituloModalPeriodo").textContent =
        "Editar período escolar";

    document.getElementById("mensajeFormulario").innerHTML = "";

    modalPeriodo.show();
}

// REGISTRAR O ACTUALIZAR
async function guardarPeriodo(evento) {

    evento.preventDefault();

    const id = document.getElementById("periodoId").value;
    const nombre = document.getElementById("nombrePeriodo").value.trim();
    const fechaInicio = document.getElementById("fechaInicio").value;
    const fechaFin = document.getElementById("fechaFin").value;

    const mensaje = document.getElementById("mensajeFormulario");
    const boton = document.getElementById("btnGuardarPeriodo");

    if (!nombre || !fechaInicio || !fechaFin) {

        mensaje.innerHTML = `
            <div class="alert alert-warning">
                Completa todos los campos obligatorios.
            </div>
        `;

        return;
    }

    if (fechaFin < fechaInicio) {

        mensaje.innerHTML = `
            <div class="alert alert-warning">
                La fecha de finalización no puede ser anterior
                a la fecha de inicio.
            </div>
        `;

        return;
    }

    const datos = {
        nombre,
        fechaInicio,
        fechaFin
    };

    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(
            id ? `/periodosEscolar/${id}` : "/periodosEscolar",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(datos)
            }
        );

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorPeriodo(respuesta));
        }

        modalPeriodo.hide();

        mostrarMensajeGeneral(
            "success",
            id
                ? "Período escolar actualizado correctamente."
                : "Período escolar registrado correctamente."
        );

        await cargarPeriodos();

    } catch (error) {

        mensaje.innerHTML = `
            <div class="alert alert-danger">
                ${escaparPeriodo(error.message)}
            </div>
        `;

    } finally {

        boton.disabled = false;
        boton.textContent = "Guardar";
    }
}

// ACTIVAR O DESACTIVAR PERÍODO
async function cambiarEstadoPeriodo(id, accion) {

    const periodo = listaPeriodos.find(
        item => String(item.id) === String(id)
    );

    if (!periodo) {
        alert("No se encontró el período seleccionado.");
        return;
    }

    const accionTexto = accion === "activar" ? "activar" : "desactivar";

    if (!confirm(`¿Estás seguro de que deseas ${accionTexto} el período "${periodo.nombre}"?`)) {
        return;
    }

    try {

        const respuesta = await solicitudAutenticada(
            `/periodosEscolar/${id}/${accion}`,
            {
                method: "PATCH"
            }
        );

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorPeriodo(respuesta));
        }

        mostrarMensajeGeneral(
            "success",
            `Período escolar ${accionTexto === "activar" ? "activado" : "desactivado"} correctamente.`
        );

        await cargarPeriodos();

    } catch (error) {

        mostrarMensajeGeneral("danger", error.message);
    }
}

// EVENTOS
document.getElementById("btnNuevoPeriodo")
    .addEventListener("click", nuevoPeriodo);

document.getElementById("buscarPeriodo")
    .addEventListener("input", aplicarBusquedaPeriodos);

document.getElementById("formPeriodo")
    .addEventListener("submit", guardarPeriodo);

document.getElementById("tablaPeriodos")
    .addEventListener("click", evento => {

        const boton = evento.target.closest("button[data-accion]");

        if (!boton) return;

        const accion = boton.dataset.accion;
        const id = boton.dataset.id;

        if (accion === "editar") {
            editarPeriodo(id);
        }

        if (accion === "activar" || accion === "desactivar") {
            cambiarEstadoPeriodo(id, accion);
        }
    });