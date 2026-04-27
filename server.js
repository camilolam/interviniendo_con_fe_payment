/**
 * @file server.js
 * @description API para gestionar pagos con Mercado Pago.
 * Desarrollado con Node.js y Express.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { MercadoPagoConfig, Preference } = require('mercadopago');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de Mercado Pago
// IMPORTANTE: Asegúrate de configurar MP_ACCESS_TOKEN en tu archivo .env
const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN || 'TEST-YOUR-TOKEN-HERE'
});

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos (Frontend sencillo)
app.use(express.static(path.join(__dirname, 'public')));

/**
 * @route GET /payment-info
 * @description Recibe parámetros en la URL y redirige al front-end con la información.
 * @param {string} title - Título del producto.
 * @param {number} price - Precio unitario.
 * @param {number} quantity - Cantidad.
 */
app.get('/payment-info', (req, res) => {
    const { title, price, quantity } = req.query;

    if (!title || !price || !quantity) {
        return res.status(400).json({ error: 'Faltan parámetros obligatorios: title, price, quantity' });
    }

    // Redirigimos a la página principal del front-end pasando los datos por query strings
    // El front-end se encargará de mostrar el resumen.
    const redirectUrl = `/?title=${encodeURIComponent(title)}&price=${price}&quantity=${quantity}`;
    res.redirect(redirectUrl);
});

/**
 * @route POST /create-preference
 * @description Crea una preferencia de pago en Mercado Pago y retorna el ID o URL de inicio.
 */
app.post('/create-preference', async (req, res) => {
    try {
        const { title, price, quantity } = req.body;

        if (!title || !price || !quantity) {
            return res.status(400).json({ error: 'Faltan datos en el cuerpo de la petición' });
        }

        const preference = new Preference(client);

        const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;

        const result = await preference.create({
            body: {
                items: [
                    {
                        title: title,
                        unit_price: Number(price),
                        quantity: Number(quantity),
                        currency_id: 'COP' // Cambia según tu país (e.g., 'ARS', 'MXN', 'BRL')
                    }
                ],
                back_urls: {
                    success: `${baseUrl}/payment-success?title=${encodeURIComponent(title)}`,
                    failure: `${baseUrl}/payment-failure`,
                    pending: `${baseUrl}/payment-pending`
                },
                auto_return: 'approved',
            }
        });

        console.log('Preferencia creada:', result.id);

        // Retornamos el ID y el enlace para iniciar el pago
        res.json({
            id: result.id,
            init_point: result.init_point
        });

    } catch (error) {
        console.error('Error al crear preferencia:', error);
        res.status(500).json({
            error: 'Ocurrió un error al procesar el pago',
            detail: error.message
        });
    }
});

// ==========================================
// RUTAS DE CALLBACK (RETORNO DEL PAGO)
// ==========================================

/**
 * @route GET /payment-success
 * @description Intercepta el retorno exitoso de Mercado Pago y redirige condicionadamente.
 */
app.get('/payment-success', (req, res) => {
    // Mercado Pago enviará varios parámetros como payment_id, status, etc.
    // También recibimos el 'title' que inyectamos dinámicamente.
    const { title, payment_id } = req.query;

    console.log(`Pago Exitoso. ID: ${payment_id}, Producto: ${title}`);

    // EJEMPLO: Redirección dinámica según el título del producto. 
    // Reemplaza estas URLs con las de tus páginas finales.
    if (title === 'Kit manejo de las emociones') {
        return res.redirect('https://www.interviniendoconfe.com/pago-exitoso-emociones');
    } else if (title === 'Kit Sanación interior') {
        return res.redirect('https://www.interviniendoconfe.com/pago-exitoso-sanacion-interior');
    } else {
        // Página de éxito por defecto
        return res.redirect('https://www.interviniendoconfe.com/pago-exitoso-generico');
    }
});

app.get('/payment-failure', (req, res) => {
    // Redirigir a una página indicando que el pago falló o fue rechazado
    res.redirect('https://www.interviniendoconfe.com/pago-rechazado');
});

app.get('/payment-pending', (req, res) => {
    // Redirigir a una página indicando que el pago está pendiente (ej. pago en efectivo)
    res.redirect('https://www.interviniendoconfe.com/pago-pendiente');
});

// Inicio del servidor
app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`Servidor iniciado en http://localhost:${PORT}`);
    console.log(`Entorno: ${process.env.NODE_ENV}`);
    console.log(`Esperando Access Token de Mercado Pago en .env`);
    console.log(`=================================================`);
});
