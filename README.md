# Backend II - Clase 5: Roles y Autorización

## Plataforma de Eventos e Inscripciones

### Descripción

Este proyecto corresponde a la **Clase 5** del curso Backend II, donde se implementa el sistema de **Roles y Autorización** mediante middleware personalizado.

La API continúa utilizando:

* Node.js
* Express
* MongoDB
* Mongoose
* JWT
* Cookies HTTP Only
* bcrypt
* Passport.js
* **Middleware de autorización por roles**

La arquitectura mantiene separadas las responsabilidades de **Routes, Passport Strategies, Controllers, DAO, DTO, Models y Middlewares de autorización**.

---

# Objetivos de la Clase 5

La implementación tiene como objetivos:

* Implementar un sistema de roles en el modelo de usuario.
* Crear un middleware de autorización que verifique roles.
* Proteger rutas específicas según el rol del usuario.
* Mantener la autenticación mediante Passport.js.
* Integrar el middleware de autorización con las estrategias de Passport.
* Mantener la separación entre autenticación (quién eres) y autorización (qué puedes hacer).
* Implementar tres roles: `user`, `organizer`, `admin`.
* Prevenir que usuarios sin el rol adecuado accedan a recursos protegidos.

---

# Conceptos Clave

## Autenticación vs Autorización

**Autenticación**: Verifica la identidad del usuario (quién eres).
- Implementada mediante Passport.js con estrategias `register`, `login`, `current`, `github`.

**Autorización**: Verifica los permisos del usuario (qué puedes hacer).
- Implementada mediante middleware `authorizeRoles` que valida los roles.

---

# Modelo de Usuario con Roles

El modelo de usuario (`src/models/user.model.js`) define tres roles:

```javascript
role: {
  type: String,
  enum: ["user", "organizer", "admin"],
  default: "user"
}
```

**Roles disponibles:**
- **`user`**: Rol por defecto para usuarios registrados.
- **`organizer`**: Rol para usuarios que pueden organizar eventos.
- **`admin`**: Rol administrativo con permisos completos.

El modelo también incluye campos para autenticación con proveedores externos:

```javascript
provider: {
  type: String,
  enum: ["local", "github"],
  default: "local"
},
providerId: {
  type: String,
  default: null
}
```

---

# Middleware de Autorización

El middleware `authorizeRoles` (`src/middlewares/authorizeRoles.middleware.js`) es el componente central de autorización.

## Código del Middleware

```javascript
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: "error",
        message: "Usuario no autenticado"
      })
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: "error",
        message: "No tiene permisos para acceder a este recurso"
      })
    }

    next()
  }
}
```

## Funcionamiento

El middleware:
1. **Verifica autenticación**: Comprueba que `req.user` existe (esto lo garantiza Passport).
2. **Verifica autorización**: Comprueba que el rol del usuario está en la lista de roles permitidos.
3. **Permite o deniega acceso**: Si el rol es válido, llama a `next()`. Si no, retorna 403 Forbidden.

## Uso en Rutas

El middleware se utiliza de la siguiente manera:

```javascript
import { authorizeRoles } from "../middlewares/authorizeRoles.middleware.js"

// Solo usuarios con rol "user" pueden acceder
router.get("/current", 
  passport.authenticate("current", {session: false}), 
  authorizeRoles("user"), 
  current
);

// Solo administradores pueden acceder
router.delete("/users/:id", 
  passport.authenticate("current", {session: false}), 
  authorizeRoles("admin"), 
  deleteUser
);

// Organizadores y administradores pueden acceder
router.post("/events", 
  passport.authenticate("current", {session: false}), 
  authorizeRoles("organizer", "admin"), 
  createEvent
);
```

---

# Flujo Completo: Autenticación + Autorización

```text
CLIENTE
   │
   │ Request con cookie JWT
   ▼
ROUTE
   │
   ▼ passport.authenticate("current")
PASSPORT (Autenticación)
   │
   ▼ valida JWT
   ▼ busca usuario
   ▼ req.user = usuario
   │
   ▼ authorizeRoles("admin")
MIDDLEWARE (Autorización)
   │
   ▼ verifica req.user existe
   ▼ verifica req.user.role === "admin"
   │
   ├───────────────┐
   │               │
   ▼               ▼
autorizado    no autorizado
   │               │
   ▼               ▼
next()         403 Forbidden
   │
   ▼
CONTROLLER
   │
   ▼
RESPUESTA
```

---

# DTO y Roles

El DTO (`src/dto/user.dto.js`) incluye el rol en la respuesta al cliente:

```javascript
export class UserDTO {
  constructor(user) {
    this.id = user._id;
    this.email = user.email;
    this.role = user.role;
  }
}
```

**Respuesta de `/current`:**

```json
{
  "status": "success",
  "payload": {
    "id": "665f2a...",
    "email": "ana@mail.com",
    "role": "user"
  }
}
```

El cliente puede conocer su rol para adaptar la interfaz según sus permisos.

---

# Estrategias de Passport

## Estrategia Register

Asigna el rol por defecto (`user`) al crear un nuevo usuario:

```javascript
const newUser = await userService.registerUser({
  first_name,
  last_name,
  email,
  password
});
// El servicio asigna role: "user" por defecto
```

## Estrategia Login

Autentica al usuario y lo deja disponible en `req.user`:

```javascript
const user = await userDAO.getUserByEmail(normalizedEmail);
const validPassword = await isValidPassword(password, user.password);
return done(null, user); // req.user = user
```

## Estrategia Current

Valida el JWT y recupera el usuario:

```javascript
const user = await userDAO.getUserById(payload.id);
return done(null, user); // req.user = user con su role
```

## Estrategia GitHub

Permite autenticación con GitHub OAuth:

```javascript
const user = await userService.registerGithubUser({
  first_name,
  last_name,
  email,
  providerId: profile.id
});
```

---

# Rutas Implementadas

| Método | Endpoint                 | Autenticación | Autorización | Descripción                 |
| ------ | ------------------------ | ------------- | ------------ | --------------------------- |
| POST   | `/api/sessions/register` | No            | No           | Registrar usuario           |
| POST   | `/api/sessions/login`    | No            | No           | Autenticar usuario          |
| GET    | `/api/sessions/github`   | No            | No           | Iniciar flujo GitHub        |
| GET    | `/api/sessions/github/callback` | Passport | No | Callback GitHub |
| GET    | `/api/sessions/current`  | `current`     | `user`       | Obtener usuario autenticado |
| POST   | `/api/sessions/logout`   | No            | No           | Eliminar cookie             |

---

# Casos de Uso de Autorización

## 1. Usuario con rol correcto

```text
GET /api/sessions/current
   ↓
Cookie JWT válida
   ↓
Passport autentica
   ↓
req.user.role = "user"
   ↓
authorizeRoles("user")
   ↓
role está en lista permitida
   ↓
next()
   ↓
200 OK
```

## 2. Usuario sin rol correcto

```text
DELETE /api/users/123
   ↓
Cookie JWT válida
   ↓
Passport autentica
   ↓
req.user.role = "user"
   ↓
authorizeRoles("admin")
   ↓
role NO está en lista permitida
   ↓
403 Forbidden
{
  "status": "error",
  "message": "No tiene permisos para acceder a este recurso"
}
```

## 3. Usuario no autenticado

```text
GET /api/sessions/current
   ↓
Sin cookie JWT
   ↓
Passport falla autenticación
   ↓
401 Unauthorized
```

---

# Códigos de Estado HTTP

- **200 OK**: Solicitud exitosa.
- **201 Created**: Recurso creado (registro).
- **401 Unauthorized**: Usuario no autenticado (sin JWT o JWT inválido).
- **403 Forbidden**: Usuario autenticado pero sin permisos suficientes (rol incorrecto).
- **500 Internal Server Error**: Error del servidor.

---

# Variables de Entorno

```env
PORT=3000
MONGO_URL=
JWT_SECRET=
JWT_EXPIRES_IN=1h
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:3000/api/sessions/github/callback
```

---

# Estructura del Proyecto

```text
src/
│
├── app.js                          # Punto de entrada
│
├── config/
│   └── passport.config.js          # Estrategias de Passport
│
├── controllers/
│   └── sessions.controller.js     # Controladores de sesiones
│
├── dao/
│   └── user.dao.js                 # Data Access Object
│
├── dto/
│   └── user.dto.js                 # Data Transfer Object
│
├── middlewares/
│   └── authorizeRoles.middleware.js # Middleware de autorización
│
├── models/
│   └── user.model.js               # Modelo Mongoose con roles
│
├── routes/
│   └── sessions.router.js         # Rutas con autorización
│
├── services/
│   └── user.service.js             # Lógica de negocio
│
└── utils/
    ├── hash.js                     # Utilidades de hashing
    └── jwt.js                      # Generación de JWT

.env
.env.example
.gitignore
package.json
README.md
```

---

# Seguridad

## Protección de Rutas

- **Autenticación**: Siempre verificar que el usuario está autenticado antes de verificar autorización.
- **Autorización**: Verificar que el usuario tiene el rol adecuado para acceder al recurso.
- **Orden**: Primero Passport, luego `authorizeRoles`.

```javascript
// Orden correcto
router.get("/admin", 
  passport.authenticate("current", {session: false}), // 1. Autenticación
  authorizeRoles("admin"),                            // 2. Autorización
  adminController
);
```

## No exponer información sensible

- El DTO nunca incluye `password`.
- El rol se incluye para que el cliente pueda adaptar la UI.
- Los errores de autorización son genéricos (no revelan qué roles son válidos).

---

# Pruebas Recomendadas

1. **Registro**: Verificar que nuevos usuarios obtienen rol `user` por defecto.
2. **Login**: Verificar que el token JWT incluye el rol en el payload.
3. **Current**: Verificar que el DTO incluye el rol en la respuesta.
4. **Autorización**: Intentar acceder a una ruta protegida con un rol incorrecto (debería dar 403).
5. **Sin autenticación**: Intentar acceder a una ruta protegida sin token (debería dar 401).
6. **GitHub**: Verificar que usuarios de GitHub obtienen rol `user` por defecto.

---

# Resumen de la Clase 5

Esta clase implementa:

- **Roles**: `user`, `organizer`, `admin` en el modelo de usuario.
- **Middleware de autorización**: `authorizeRoles` para proteger rutas.
- **Integración con Passport**: Autenticación + Autorización en cascada.
- **DTO con roles**: El cliente conoce su rol para adaptar la interfaz.
- **Separación de responsabilidades**: Autenticación (Passport) vs Autorización (Middleware).

La arquitectura permite escalar fácilmente agregando nuevos roles y protegiendo nuevas rutas según los permisos requeridos.
