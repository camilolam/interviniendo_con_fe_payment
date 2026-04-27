# Pasarela de Pago - Mercado Pago (Node.js)

Este proyecto es una API profesional para gestionar pagos utilizando el SDK de Mercado Pago.

## Estructura del Proyecto

- `server.js`: Servidor Express con la integración de Mercado Pago.
- `.env`: Configuración de credenciales (Access Token).
- `public/index.html`: Una interfaz minimalista y moderna para confirmar el pago.
- `package.json`: Definición de dependencias y scripts de inicio.

## Requisitos Previos

1. Node.js instalado (v14 o superior).
2. Un **Access Token** de Mercado Pago (puedes obtenerlo en el Panel de Desarrolladores de Mercado Pago).

## Instalación y Uso

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Configura tu Access Token en el archivo `.env`:
   ```env
   MP_ACCESS_TOKEN=TU_ACCESS_TOKEN_AQUI
   ```

3. Inicia el servidor:
   ```bash
   npm start
   ```

4. Prueba el flujo de pago:
   Abre tu navegador y accede a la siguiente URL (reemplaza los valores si lo deseas):
   [http://localhost:3000/payment-info?title=Producto%20Increible&price=50000&quantity=1](http://localhost:3000/payment-info?title=Producto%20Increible&price=50000&quantity=1)

## Endpoints

### 1. GET `/payment-info`
Recibe los datos del producto por URL y redirige a la vista de confirmación.
- **Parámetros**: `title`, `price`, `quantity`.

### 2. POST `/create-preference`
Crea la preferencia en Mercado Pago. Es llamado automáticamente por el botón del frontend.
- **Body JSON**: `{ "title": "...", "price": 100, "quantity": 1 }`

---
*Desarrollado con ❤️ para gestión de pagos eficiente.*
