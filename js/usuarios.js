
document.addEventListener("DOMContentLoaded", function() {

    const token = obtenerToken();
    const usuarioSesion = obtenerUsuario();

    if (!token || !usuarioSesion) {
        window.location.href = "../index.html";
        return;
    }

    const tabla = document.getElementById("tablaUsuarios");
    const buscar = document.getElementById("buscarUsuario");
    const mensaje = document.getElementById("mensaje");
    const total = document.getElementById("totalUsuarios");

    // Elementos del registro
    const formulario = document.getElementById("formUsuario");
    const mensajeFormulario = document.getElementById("mensajeFormulario");
    const botonGuardar = document.getElementById("btnGuardarUsuario");

    const modalElemento = document.getElementById("modalUsuario");
    const modalUsuario = new bootstrap.Modal(modalElemento);

    // Elementos de edición
    const formularioEditar = document.getElementById("formEditarUsuario");
    const mensajeEditar = document.getElementById("mensajeEditar");
    const botonActualizar = document.getElementById("btnActualizarUsuario");

    const modalEditarElemento = document.getElementById("modalEditarUsuario");
    const modalEditar = new bootstrap.Modal(modalEditarElemento);

    let listaUsuarios = [];

    // Obtener el rol del usuario autenticado desde el JWT
    function obtenerRolSesion() {

        try {

            const payload = token.split(".")[1];
            const base64 = payload
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const datos = JSON.parse(
                decodeURIComponent(
                    atob(base64)
                        .split("")
                        .map(letra =>
                            "%" + letra.charCodeAt(0)
                                .toString(16).padStart(2, "0")
                        )
                        .join("")
                )
            );

            return datos.rolNombre;

        } catch (error) {

            console.error("No se pudo leer el rol:", error);
            return null;

        }
    }

    const rolSesion = obtenerRolSesion();

    if (!["DIRECTOR", "SUBDIRECTOR"].includes(rolSesion)) {
        window.location.href = "dashboard.html";
        return;
    }

    // Evitar insertar HTML recibido desde la API
    function escaparHTML(valor) {

        return String(valor ?? "").replace(/[&<>"']/g, function(caracter) {

            const equivalencias = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return equivalencias[caracter];

        });

    }

    function mostrarMensaje(texto, tipo) {
        mensaje.className = "alert alert-" + tipo;
        mensaje.textContent = texto;
    }

    function mostrarMensajeFormulario(texto, tipo) {
        mensajeFormulario.className = "alert alert-" + tipo + " mt-3 mb-0";
        mensajeFormulario.textContent = texto;
    }

    function mostrarMensajeEditar(texto, tipo) {
        mensajeEditar.className = "alert alert-" + tipo + " mt-3 mb-0";
        mensajeEditar.textContent = texto;
    }

    // Obtener mensaje de error de la API
    async function obtenerMensajeError(respuesta) {

        try {

            const datos = await respuesta.json();

            return datos.mensaje ||
                   datos.message ||
                   datos.error ||
                   "Ocurrió un error al procesar la solicitud.";

        } catch (error) {

            return "Ocurrió un error al procesar la solicitud.";

        }
    }

    // Cargar listado de usuarios
    async function cargarUsuarios() {

        tabla.innerHTML = `
            <tr>
                <td colspan="8" class="text-center">
                    Cargando usuarios...
                </td>
            </tr>
        `;

        try {

            const respuesta = await solicitudAutenticada("/usuarios");

            if (!respuesta.ok) {
                throw new Error(await obtenerMensajeError(respuesta));
            }

            listaUsuarios = await respuesta.json();

            aplicarBusqueda();

            mensaje.className = "alert d-none";

        } catch (error) {

            console.error(error);

            mostrarMensaje(error.message, "danger");

            tabla.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-danger">
                        No se pudieron cargar los usuarios.
                    </td>
                </tr>
            `;

        }
    }

    // Dibujar usuarios en la tabla
    function mostrarUsuarios(usuarios) {

        tabla.innerHTML = "";

        total.textContent =
            "Total de usuarios encontrados: " + usuarios.length;

        if (usuarios.length === 0) {

            tabla.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-muted">
                        No se encontraron usuarios.
                    </td>
                </tr>
            `;

            return;
        }

        usuarios.forEach(function(usuario) {

            const estado = usuario.activo
                ? '<span class="badge text-bg-success">Activo</span>'
                : '<span class="badge text-bg-danger">Inactivo</span>';

            const botonEstado = usuario.activo
                ? `
                    <button class="btn btn-sm btn-outline-danger"
                            data-accion="desactivar"
                            data-id="${escaparHTML(usuario.id)}">
                        Desactivar
                    </button>
                `
                : `
                    <button class="btn btn-sm btn-outline-success"
                            data-accion="activar"
                            data-id="${escaparHTML(usuario.id)}">
                        Activar
                    </button>
                `;

            const botonCambiarRol = `
                <button class="btn btn-sm btn-info"
                        data-accion="cambiar-rol"
                        data-id="${escaparHTML(usuario.id)}">
                    Cambiar rol
                </button>
            `;

            const fila = document.createElement("tr");

            fila.innerHTML = `
                <td>${escaparHTML(usuario.nombreCompleto)}</td>
                <td>${escaparHTML(usuario.correo)}</td>
                <td>${escaparHTML(usuario.dui || "No registrado")}</td>
                <td>${escaparHTML(usuario.telefono || "No registrado")}</td>
                <td>${escaparHTML(usuario.rol)}</td>
                <td>${estado}</td>
                <td>
                    <div class="d-flex flex-wrap gap-1">

                        <button class="btn btn-sm btn-outline-primary"
                                data-accion="editar"
                                data-id="${escaparHTML(usuario.id)}">
                            Editar
                        </button>

                        ${botonEstado}
                        ${botonCambiarRol}

                    </div>
                </td>
            `;

            tabla.appendChild(fila);

        });

    }

    // Aplicar búsqueda
    function aplicarBusqueda() {

        const termino = buscar.value.toLowerCase().trim();

        const filtrados = listaUsuarios.filter(function(usuario) {

            return (
                String(usuario.nombreCompleto || "").toLowerCase().includes(termino) ||
                String(usuario.correo || "").toLowerCase().includes(termino) ||
                String(usuario.dui || "").toLowerCase().includes(termino) ||
                String(usuario.rol || "").toLowerCase().includes(termino)
            );

        });

        mostrarUsuarios(filtrados);

    }

    buscar.addEventListener("input", aplicarBusqueda);

    // Cargar roles desde la API
    async function cargarRoles() {

        const selector = document.getElementById("rolId");

        selector.innerHTML = `
            <option value="">Seleccione un rol</option>
        `;

        try {

            const respuesta = await solicitudAutenticada("/roles");

            if (!respuesta.ok) {
                throw new Error(await obtenerMensajeError(respuesta));
            }

            const roles = await respuesta.json();

            roles.forEach(function(rol) {

                // El subdirector no puede crear directores
                if (
                    rolSesion === "SUBDIRECTOR" &&
                    rol.nombre.toUpperCase() === "DIRECTOR"
                ) {
                    return;
                }

                const opcion = document.createElement("option");

                opcion.value = rol.id;
                opcion.textContent = rol.nombre;

                selector.appendChild(opcion);

            });

        } catch (error) {

            console.error(error);

            selector.innerHTML = `
                <option value="">No se pudieron cargar los roles</option>
            `;

            mostrarMensajeFormulario(error.message, "danger");

        }
    }

    // Registrar usuario
    formulario.addEventListener("submit", async function(evento) {

        evento.preventDefault();

        botonGuardar.disabled = true;
        botonGuardar.textContent = "Registrando...";

        mensajeFormulario.className = "alert d-none";

        const nuevoUsuario = {

            nombres: document.getElementById("nombres").value.trim(),

            apellidos: document.getElementById("apellidos").value.trim(),

            dui: document.getElementById("dui").value.trim() || null,

            correo: document.getElementById("correo").value.trim(),

            telefono: document.getElementById("telefono").value.trim() || null,

            password: document.getElementById("password").value,

            rolId: Number(document.getElementById("rolId").value)

        };

        try {

            const respuesta = await solicitudAutenticada("/usuarios", {
                method: "POST",
                body: JSON.stringify(nuevoUsuario)
            });

            if (!respuesta.ok) {
                throw new Error(await obtenerMensajeError(respuesta));
            }

            const usuarioCreado = await respuesta.json();

            mostrarMensaje(
                "Usuario " + usuarioCreado.nombreCompleto +
                " registrado correctamente.",
                "success"
            );

            formulario.reset();

            modalUsuario.hide();

            await cargarUsuarios();

        } catch (error) {

            console.error(error);

            mostrarMensajeFormulario(error.message, "danger");

        } finally {

            botonGuardar.disabled = false;
            botonGuardar.textContent = "Registrar usuario";

        }

    });

    // Preparar formulario de edición
    function prepararEdicion(usuario) {

        document.getElementById("editarId").value = usuario.id;
        document.getElementById("editarNombres").value = usuario.nombres || "";
        document.getElementById("editarApellidos").value = usuario.apellidos || "";
        document.getElementById("editarDui").value = usuario.dui || "";
        document.getElementById("editarTelefono").value = usuario.telefono || "";
        document.getElementById("editarCorreo").value = usuario.correo || "";

        mensajeEditar.className = "alert d-none";

        modalEditar.show();

    }

    // Guardar cambios del usuario
    formularioEditar.addEventListener("submit", async function(evento) {

        evento.preventDefault();

        const id = document.getElementById("editarId").value;

        const datosActualizados = {

            nombres: document.getElementById("editarNombres").value.trim(),

            apellidos: document.getElementById("editarApellidos").value.trim(),

            dui: document.getElementById("editarDui").value.trim() || null,

            correo: document.getElementById("editarCorreo").value.trim(),

            telefono: document.getElementById("editarTelefono").value.trim() || null

        };

        botonActualizar.disabled = true;
        botonActualizar.textContent = "Guardando...";

        mensajeEditar.className = "alert d-none";

        try {

            const respuesta = await solicitudAutenticada("/usuarios/" + id, {
                method: "PUT",
                body: JSON.stringify(datosActualizados)
            });

            if (!respuesta.ok) {
                throw new Error(await obtenerMensajeError(respuesta));
            }

            mostrarMensaje("Los datos del usuario se actualizaron correctamente.", "success");

            modalEditar.hide();

            await cargarUsuarios();

        } catch (error) {

            console.error(error);

            mostrarMensajeEditar(error.message, "danger");

        } finally {

            botonActualizar.disabled = false;
            botonActualizar.textContent = "Guardar cambios";

        }

    });

    // Activar o desactivar una cuenta
    async function cambiarEstadoUsuario(id, accion) {

        const usuario = listaUsuarios.find(function(item) {
            return String(item.id) === String(id);
        });

        if (!usuario) {
            mostrarMensaje("No se encontró el usuario seleccionado.", "danger");
            return;
        }

        const esActivacion = accion === "activar";

        const confirmacion = esActivacion
            ? "¿Deseas activar la cuenta de " + usuario.nombreCompleto + "?"
            : "¿Deseas desactivar la cuenta de " + usuario.nombreCompleto + "?";

        if (!window.confirm(confirmacion)) {
            return;
        }

        const endpoint = esActivacion
            ? "/usuarios/" + id + "/activar"
            : "/usuarios/" + id + "/desactivar";

        try {

            const respuesta = await solicitudAutenticada(endpoint, {
                method: "PATCH"
            });

            if (!respuesta.ok) {
                throw new Error(await obtenerMensajeError(respuesta));
            }

            mostrarMensaje(
                esActivacion
                    ? "La cuenta se activó correctamente."
                    : "La cuenta se desactivó correctamente.",
                "success"
            );

            await cargarUsuarios();

        } catch (error) {

            console.error(error);

            mostrarMensaje(error.message, "danger");

        }
    }

    // Detectar clics en los botones de la tabla
    tabla.addEventListener("click", function(evento) {

        const boton = evento.target.closest("button[data-accion]");

        if (!boton) {
            return;
        }

        const accion = boton.dataset.accion;
        const id = boton.dataset.id;

        if (accion === "editar") {

            const usuario = listaUsuarios.find(function(item) {
                return String(item.id) === String(id);
            });

            if (usuario) {
                prepararEdicion(usuario);
            }

        } else if (accion === "cambiar-rol") {
            abrirModalCambiarRol(id);
        }
        else if (accion === "activar" || accion === "desactivar") {

            cambiarEstadoUsuario(id, accion);

        }

    });

    // Limpiar formulario de registro al cerrar el modal
    modalElemento.addEventListener("hidden.bs.modal", function() {

        formulario.reset();
        mensajeFormulario.className = "alert d-none";

    });

    // Limpiar formulario de edición al cerrar el modal
    modalEditarElemento.addEventListener("hidden.bs.modal", function() {

        formularioEditar.reset();
        mensajeEditar.className = "alert d-none";

    });

    // Recargar listado
    document.getElementById("btnRecargar")
        .addEventListener("click", cargarUsuarios);

    // Carga inicial
    cargarRoles();
    cargarUsuarios();


        // ==========================================
        // CAMBIAR ROL DE USUARIO
        // ==========================================

        async function abrirModalCambiarRol(id) {

            const usuarioObjetivo = listaUsuarios.find(
                usuario => String(usuario.id) === String(id)
            );

            if (!usuarioObjetivo) {
                alert("No se encontró el usuario seleccionado.");
                return;
            }

            const usuarioActual = obtenerUsuario();

            // Evitar que el usuario cambie su propio rol
            if (
                usuarioActual?.correo?.toLowerCase() ===
                usuarioObjetivo.correo?.toLowerCase()
            ) {
                alert("No puedes modificar tu propio rol.");
                return;
            }

            document.getElementById("cambiarRolIdUsuario").value =
                usuarioObjetivo.id;

            document.getElementById("nombreUsuarioCambiarRol").textContent =
                usuarioObjetivo.nombreCompleto;

            document.getElementById("mensajeCambiarRol").innerHTML = "";

            const select = document.getElementById("nuevoRolId");

            select.innerHTML = '<option value="">Cargando roles...</option>';

            const modal = bootstrap.Modal.getOrCreateInstance(
                document.getElementById("modalCambiarRol")
            );

            modal.show();

            try {

                const respuesta = await solicitudAutenticada("/roles");

                if (!respuesta.ok) {
                    throw new Error("No fue posible cargar los roles.");
                }

                const roles = await respuesta.json();

                const rolActual = usuarioActual.rolNombre;

                const rolesPermitidos = roles.filter(rol => {

                    // El subdirector no puede asignar DIRECTOR
                    if (
                        rolActual === "SUBDIRECTOR" &&
                        rol.nombre === "DIRECTOR"
                    ) {
                        return false;
                    }

                    return true;
                });

                select.innerHTML = '<option value="">Selecciona un rol</option>';

                rolesPermitidos.forEach(rol => {

                    const opcion = document.createElement("option");

                    opcion.value = rol.id;
                    opcion.textContent = rol.nombre;

                    if (Number(rol.id) === Number(usuarioObjetivo.rolId)) {
                        opcion.selected = true;
                    }

                    select.appendChild(opcion);
                });

            } catch (error) {

                select.innerHTML = '<option value="">Error al cargar roles</option>';

                document.getElementById("mensajeCambiarRol").innerHTML =
                    `<div class="alert alert-danger">${escaparHTML(error.message)}</div>`;
            }
        }


        // ==========================================
        // GUARDAR CAMBIO DE ROL
        // ==========================================

        async function guardarNuevoRol() {

            const id = document.getElementById("cambiarRolIdUsuario").value;

            const rolId = document.getElementById("nuevoRolId").value;

            const mensaje = document.getElementById("mensajeCambiarRol");

            if (!rolId) {
                mensaje.innerHTML =
                    '<div class="alert alert-warning">Selecciona un rol.</div>';
                return;
            }

            const boton = document.getElementById("btnGuardarNuevoRol");

            boton.disabled = true;
            boton.textContent = "Guardando...";

            try {

                const respuesta = await solicitudAutenticada(
                    `/usuarios/${id}/rol`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({
                            rolId: Number(rolId)
                        })
                    }
                );

                let datos = {};

                try {
                    datos = await respuesta.json();
                } catch (error) {
                    // La respuesta puede venir sin contenido.
                }

                if (!respuesta.ok) {
                    throw new Error(
                        datos.mensaje ||
                        datos.message ||
                        "No fue posible cambiar el rol."
                    );
                }

                bootstrap.Modal.getInstance(
                    document.getElementById("modalCambiarRol")
                ).hide();

                alert("El rol del usuario se actualizó correctamente.");

                await cargarUsuarios();

            } catch (error) {

                mensaje.innerHTML =
                    `<div class="alert alert-danger">${escaparHTML(error.message)}</div>`;

            } finally {

                boton.disabled = false;
                boton.textContent = "Guardar cambio";
            }
        }

        // Evento del botón Guardar
        document.getElementById("btnGuardarNuevoRol")
            .addEventListener("click", guardarNuevoRol);

});