# Clase 7 - Entidad Tickets

## 📋 Descripción General

En esta clase implementamos la entidad **Tickets** siguiendo la arquitectura establecida en el proyecto. La implementación se ajusta a la estructura existente de capas: **Models → DAO → Repository → Service → Controller → Routes**.

## 🏗️ Estructura del Código de Tickets

El código relacionado con Tickets sigue el patrón de arquitectura en capas del proyecto:

### 1. **Model** (`src/models/ticket.model.js`)
- Define el esquema de MongoDB para la entidad Ticket
- Campos principales:
  - `user`: Referencia al usuario que compra el ticket
  - `event`: Referencia al evento asociado
  - `status`: Estado del ticket ("active" o "cancelled")
  - `quantity`: Cantidad de entradas (default: 1)
  - `code`: Código único del ticket (generado automáticamente)
  - `cancelledAt`: Fecha de cancelación (si aplica)

### 2. **DAO** (`src/dao/ticket.dao.js`)
- Capa de acceso a datos
- Métodos principales:
  - `create()`: Crear un nuevo ticket
  - `findById()`: Buscar ticket por ID con populate de user y event
  - `findByUserAndEvent()`: Verificar si el usuario ya tiene ticket activo para un evento
  - `updateById()`: Actualizar ticket por ID
  - `findAll()`: Listar tickets con filtros y paginación
  - `count()`: Contar tickets según filtro
  - `getReservedTicketsCount()`: Calcular total de tickets reservados para un evento (usando aggregation)

### 3. **Repository** (`src/repositories/ticket.repository.js`)
- Capa de repositorio que abstrae el DAO
- Implementa los mismos métodos que el DAO
- Actúa como intermediario entre Service y DAO

### 4. **Service** (`src/services/ticket.service.js`)
- Lógica de negocio de Tickets
- Funcionalidades principales:
  - `createTicket()`: Creación de ticket con validaciones:
    - Verifica que el evento exista y esté publicado
    - Valida que el evento no haya pasado
    - Verifica que el usuario no tenga un ticket activo previo
    - Controla la capacidad disponible del evento
    - Genera código único del ticket
    - **Envía email de confirmación** al usuario
  - `getTicketById()`: Obtener ticket por ID
  - `getTickets()`: Listar tickets con filtros, paginación y ordenamiento
  - `getTicketsByUser()`: Listar tickets de un usuario específico
  - `cancelTicket()`: Cancelar un ticket (con validaciones de permisos y fecha del evento)

### 5. **Controller** (`src/controllers/ticket.controller.js`)
- Maneja las solicitudes HTTP
- Conecta las rutas con los servicios

### 6. **Routes** (`src/routes/tickets.router.js`)
- Define los endpoints de la API de Tickets
- Rutas principales:
  - `POST /`: Crear ticket
  - `GET /:id`: Obtener ticket por ID
  - `GET /`: Listar tickets (con filtros)
  - `GET /user/:userId`: Listar tickets de un usuario
  - `PATCH /:id/cancel`: Cancelar ticket

### 7. **Utils** (`src/utils/ticketcode.js`)
- Utilidad para generar códigos únicos de tickets
- Función `generateTicketCode()`: Genera un código alfanumérico único

---

## 📧 Implementación de Envío de Emails con Nodemailer

### Instalación de Nodemailer

Para implementar el envío de emails, utilizamos la librería **nodemailer**. Instalación:

```bash
npm install nodemailer
```

### Arquitectura del Sistema de Emails

El sistema de envío de emails se implementa en tres componentes principales:

#### 1. **Configuración del Transporter** (`src/config/nodemailer.config.js`)

Este archivo configura el objeto `transporter` que actúa como puente entre nuestra aplicación y el servicio de correo (Gmail, SendGrid, Mailtrap, etc.).

```javascript
import nodemailer from "nodemailer"

export const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: process.env.MAIL_PORT,
    secure: true,
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
    }
})
```

**Explicación:**
- `host`: Servidor SMTP del proveedor de correo
- `port`: Puerto del servidor SMTP
- `secure`: Indica si se debe usar SSL/TLS (true para puerto 465, false para 587)
- `auth`: Credenciales de autenticación (usuario y contraseña/app password)

#### 2. **Lógica de Envío de Email** (`src/services/email.service.js`)

Este archivo contiene la función que construye y envía el email.

```javascript
import { transporter } from "../config/nodemailer.config.js"

export const sendTicketConfirmationEmail = async (to, userName, eventTitle, ticketCode) => {
    try {
        await transporter.sendMail({
            from: process.env.MAIL_FROM,
            to,
            subject: "Confirmación de reserva de ticket",
            html: `<!-- HTML del email -->`
        })
    } catch (error) {
        console.error("Error al enviar email:", error)
    }
}
```

**Explicación:**
- `sendTicketConfirmationEmail()`: Función asíncrona que recibe:
  - `to`: Email del destinatario
  - `userName`: Nombre del usuario
  - `eventTitle`: Título del evento
  - `ticketCode`: Código único del ticket
- `transporter.sendMail()`: Método que envía el email al servidor SMTP
- `html`: Cuerpo del email en formato HTML con diseño personalizado
- El error se captura en un try-catch para no interrumpir el flujo si falla el envío

#### 3. **Integración en el Servicio de Tickets** (`src/services/ticket.service.js`)

El envío de email se integra en el método `createTicket()` del servicio de tickets:

```javascript
async createTicket(data, user) {
    // ... validaciones y creación del ticket ...
    
    const ticket = await this.ticketRepository.create({
        user: user._id,
        event: eventId,
        quantity,
        code
    });

    // Envío de email de confirmación
    sendTicketConfirmationEmail(
        user.email,
        user.first_name,
        event.title,
        code
    ).catch(error => {
        console.error("Error al enviar email de confirmación:", error);
    });

    return ticket;
}
```

**Explicación:**
- Después de crear exitosamente el ticket, se llama a `sendTicketConfirmationEmail()`

**⚠️ Importante para pruebas:**
Para poder probar efectivamente el envío de email real desde el backend al momento de crear un ticket, el usuario que crea el ticket debe haber registrado con una dirección de correo real y válida. El email de confirmación con el código del ticket se enviará a esa dirección. Si el usuario registrado tiene un email ficticio o inválido, el envío fallará o no llegará a ningún destino.

---

## 🔧 Configuración de Variables de Entorno para Email

### Archivo `.env`

Las variables de entorno para el envío de email con nodemailer se agregan al archivo `.env`:

```env
# PARA NODEMAILER
MAIL_HOST=smtp.gmail.com
MAIL_PORT=465
MAIL_USER=tu-email@gmail.com
MAIL_PASS=tu-app-password
MAIL_FROM=tu-email@gmail.com
```

### Datos de Configuración para Gmail

Si utilizas **Gmail** como proveedor de correo, las variables de entorno a configurar son:

| Variable | Valor para Gmail | Descripción |
|----------|------------------|-------------|
| `MAIL_HOST` | `smtp.gmail.com` | Servidor SMTP de Gmail |
| `MAIL_PORT` | `465` | Puerto SMTP  |
| `MAIL_USER` | Tu dirección de Gmail completa | Tu email de Gmail (ej: tu-email@gmail.com) |
| `MAIL_PASS` | Contraseña de aplicación | **NO es tu contraseña de Gmail**, es una "CONTRASEÑA DE APLICACIÓN" generada desde Google Account (cómo conseguirla se explica en el paso siguiente) |
| `MAIL_FROM` | Tu dirección de Gmail completa | Dirección desde la cual se envían los emails (generalmente igual a MAIL_USER) |


---

## 🎥 Pasos para obtener CONTRASEÑA DE APLICACIÓN para enviar email desde gmail con nodemailer

Para poder enviar emails desde Gmail usando Nodemailer, es necesario generar una **Contraseña de Aplicación** de Google, ya que Gmail no permite usar la contraseña normal de la cuenta por razones de seguridad.

### Pasos detallados:

1. **[VIDEO TUTORIAL - https://www.youtube.com/watch?v=ozdbDPTDk0s]**
   

2. **Resumen de los pasos:**
   - Iniciar sesión en tu cuenta de Google
   - Ir a la configuración de seguridad de la cuenta
   - Habilitar la verificación en dos pasos (2FA) si no está activa
   - Buscar la sección "Contraseñas de aplicación"
   - Crear una nueva contraseña de aplicación para "Correo"
   - Copiar la contraseña generada (solo se muestra una vez)
   - Usar esa contraseña en la variable `MAIL_PASS` del archivo `.env`

3. **Importante:**
   - Recuerda que la contraseña de aplicación es diferente a tu contraseña de Gmail

---

## 📝 Resumen de la Implementación

### Flujo Completo de Creación de Ticket con Email:

1. **Usuario** hace POST a `/tickets` enviando en el body `eventId` y `quantity`
2. **Controller** recibe la solicitud y llama a **Service**
3. **Service** valida:
   - Que el evento exista y esté publicado
   - Que el evento no haya pasado
   - Que el usuario no tenga ticket activo previo
   - Que haya capacidad disponible
4. **Service** genera código único del ticket
5. **Service** crea el ticket en MongoDB (via Repository → DAO)
6. **Service** llama a `sendTicketConfirmationEmail()` con los datos del ticket
7. **Email Service** construye el email HTML personalizado
8. **Nodemailer Transporter** envía el email a través del servidor SMTP de Gmail
9. **Service** retorna el ticket creado al usuario
10. **Usuario** recibe el email de confirmación con su código de ticket


---
