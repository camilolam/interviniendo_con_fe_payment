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
const client = new MercadoPagoConfig({
    accessToken: process.env.MP_ACCESS_TOKEN
});

if (!process.env.MP_ACCESS_TOKEN) {
    console.error('ERROR: No se encontró MP_ACCESS_TOKEN en el archivo .env');
    process.exit(1);
}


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

        const baseUrl = process.env.BASE_URL;
        
        if (!baseUrl && process.env.NODE_ENV === 'production') {
            throw new Error('BASE_URL no está configurada en el entorno de producción');
        }

        const effectiveBaseUrl = baseUrl || `http://localhost:${PORT}`;

        const result = await preference.create({
            body: {
                items: [
                    {
                        title: title,
                        unit_price: Number(price),
                        quantity: Number(quantity),
                        currency_id: 'COP'
                    }
                ],
                back_urls: {
                    success: `${effectiveBaseUrl}/payment-success?title=${encodeURIComponent(title)}`,
                    failure: `${effectiveBaseUrl}/payment-failure`,
                    pending: `${effectiveBaseUrl}/payment-pending`
                },
                auto_return: 'approved',
                notification_url: baseUrl ? `${baseUrl}/webhook` : undefined, // Solo si hay baseUrl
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
    res.redirect('https://www.interviniendoconfe.com/pago-pendiente');
});

// ==========================================
// NOTIFICACIONES IPN / WEBHOOKS
// ==========================================

/**
 * @route POST /webhook
 * @description Recibe notificaciones de Mercado Pago sobre cambios en los pagos.
 */
app.post('/webhook', async (req, res) => {
    const { query } = req;
    const topic = query.topic || query.type;

    console.log(`Webhook recibido: ${topic}`);

    try {
        if (topic === 'payment') {
            const paymentId = query.id || query['data.id'];
            console.log(`Actualización de pago: ${paymentId}`);
            // Aquí deberías consultar el estado del pago usando el SDK y actualizar tu base de datos.
            // const payment = new Payment(client);
            // const data = await payment.get({ id: paymentId });
            // console.log('Estado del pago:', data.status);
        }

        res.sendStatus(200);
    } catch (error) {
        console.error('Error en webhook:', error);
        res.sendStatus(500);
    }
});


// Inicio del servidor
app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`Servidor iniciado en http://localhost:${PORT}`);
    console.log(`Entorno: ${process.env.NODE_ENV}`);
    console.log(`Esperando Access Token de Mercado Pago en .env`);
    console.log(`=================================================`);
});
