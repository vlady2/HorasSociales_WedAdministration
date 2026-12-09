
let listaNiveles = [];

const modalNivel = new bootstrap.Modal(
    document.getElementById("modalNivel")
);

document.addEventListener("DOMContentLoaded", () => {

    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    // Obtener el rol directamente del JWT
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

    console.log("Rol obtenido del JWT:", rol);

    if (!["DIRECTOR", "SUBDIRECTOR"].includes(rol)) {
        //alert("No tienes permisos para acceder a esta sección.");
        window.location.href = "dashboard.html";
        return;
    }

    cargarNiveles();

});

// Escapar contenido para mostrarlo de forma segura
function escaparNivel(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// Mostrar errores de la API
async function obtenerErrorNivel(respuesta) {
    try {
        const datos = await respuesta.json();
        return datos.mensaje || datos.message || "Ocurrió un error.";
    } catch {
        return "Ocurrió un error al procesar la solicitud.";
    }
}

// LISTAR NIVELES
async function cargarNiveles() {

    const tabla = document.getElementById("tablaNiveles");

    tabla.innerHTML = `
        <tr>
            <td colspan="4" class="text-center">Cargando...</td>
        </tr>
    `;

    try {
        const respuesta = await solicitudAutenticada("/nivelesEducativos");

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorNivel(respuesta));
        }

        listaNiveles = await respuesta.json();
        aplicarBusquedaNiveles();

    } catch (error) {
        tabla.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-danger">
                    ${escaparNivel(error.message)}
                </td>
            </tr>
        `;
    }
}

// MOSTRAR NIVELES
function mostrarNiveles(niveles) {

    const tabla = document.getElementById("tablaNiveles");

    if (niveles.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="4" class="text-center">
                    No hay niveles educativos registrados.
                </td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = niveles.map(nivel => `
        <tr>
            <td>${escaparNivel(nivel.nombre)}</td>
            <td>${escaparNivel(nivel.descripcion || "Sin descripción")}</td>
            <td>
                <button class="btn btn-sm btn-warning"
                        data-accion="editar"
                        data-id="${escaparNivel(nivel.id)}">
                    Editar
                </button>
            </td>
        </tr>
    `).join("");
}

// BUSCAR NIVELES
function aplicarBusquedaNiveles() {

    const busqueda = document.getElementById("buscarNivel")
        .value.toLowerCase().trim();

    const filtrados = listaNiveles.filter(nivel =>
        nivel.nombre.toLowerCase().includes(busqueda) ||
        (nivel.descripcion || "").toLowerCase().includes(busqueda)
    );

    mostrarNiveles(filtrados);
}

// ABRIR MODAL PARA REGISTRAR
function nuevoNivel() {

    document.getElementById("formNivel").reset();
    document.getElementById("nivelId").value = "";
    document.getElementById("tituloModalNivel").textContent =
        "Registrar nivel educativo";
    document.getElementById("mensajeFormulario").innerHTML = "";

    modalNivel.show();
}

// ABRIR MODAL PARA EDITAR
function editarNivel(id) {

    const nivel = listaNiveles.find(
        item => String(item.id) === String(id)
    );

    if (!nivel) {
        alert("No se encontró el nivel seleccionado.");
        return;
    }

    document.getElementById("nivelId").value = nivel.id;
    document.getElementById("nombreNivel").value = nivel.nombre;
    document.getElementById("descripcionNivel").value =
        nivel.descripcion || "";

    document.getElementById("tituloModalNivel").textContent =
        "Editar nivel educativo";

    document.getElementById("mensajeFormulario").innerHTML = "";

    modalNivel.show();
}

// GUARDAR O ACTUALIZAR
async function guardarNivel(evento) {

    evento.preventDefault();

    const id = document.getElementById("nivelId").value;
    const nombre = document.getElementById("nombreNivel").value.trim();
    const descripcion = document.getElementById("descripcionNivel").value.trim();

    const mensaje = document.getElementById("mensajeFormulario");
    const boton = document.getElementById("btnGuardarNivel");

    if (!nombre) {
        mensaje.innerHTML = `
            <div class="alert alert-warning">
                El nombre del nivel es obligatorio.
            </div>
        `;
        return;
    }

    const datos = {
        nombre: nombre,
        descripcion: descripcion || null
    };

    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(
            id ? `/nivelesEducativos/${id}` : "/nivelesEducativos",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(datos)
            }
        );

        if (!respuesta.ok) {
            throw new Error(await obtenerErrorNivel(respuesta));
        }

        modalNivel.hide();

        document.getElementById("mensajeGeneral").innerHTML = `
            <div class="alert alert-success">
                ${id
                    ? "Nivel educativo actualizado correctamente."
                    : "Nivel educativo registrado correctamente."}
            </div>
        `;

        await cargarNiveles();

    } catch (error) {

        mensaje.innerHTML = `
            <div class="alert alert-danger">
                ${escaparNivel(error.message)}
            </div>
        `;

    } finally {
        boton.disabled = false;
        boton.textContent = "Guardar";
    }
}

// EVENTOS
document.getElementById("btnNuevoNivel")
    .addEventListener("click", nuevoNivel);

document.getElementById("buscarNivel")
    .addEventListener("input", aplicarBusquedaNiveles);

document.getElementById("formNivel")
    .addEventListener("submit", guardarNivel);

document.getElementById("tablaNiveles")
    .addEventListener("click", evento => {

        const boton = evento.target.closest("button[data-accion]");

        if (!boton) return;

        if (boton.dataset.accion === "editar") {
            editarNivel(boton.dataset.id);
        }
    });