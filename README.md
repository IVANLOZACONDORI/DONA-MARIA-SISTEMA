# Sistema Web Doña María

Sistema de inventario y ventas para la tienda Doña María.

## Credenciales iniciales

- Correo: `mariatiendapro@gmail.com`
- Contraseña: `123456`

## Cómo abrir en Visual Studio Code

```bash
cd dona-maria-sistema
code .
docker compose down -v
docker compose up --build
```

Luego abre: `http://localhost:8080`

## Cambios incluidos

- Al iniciar sesión, la pantalla de login desaparece y solo se muestra el sistema.
- En la parte superior derecha aparece el usuario que está usando el sistema.
- El administrador puede crear usuarios administradores o empleados.
- Los empleados pueden vender, comprar y consultar productos, inventario y stock.
- El pago solo permite Efectivo o QR.
- El QR queda en estado de espera hasta que alguien lo escanee.
- Al escanear el QR se abre una página de confirmación y el sistema cambia a “Pago con éxito”.
- Reportes diarios, semanales y mensuales en PDF, con opción de previsualizar y descargar.
- Alertas superiores de productos próximos a vencer.

## Nota sobre QR

En entorno local, el QR apunta al backend que corre en `localhost:4000`. Para probarlo desde un celular real, ambos equipos deben estar en la misma red y se recomienda configurar `PUBLIC_BASE_URL` con la IP de la computadora, por ejemplo:

```env
PUBLIC_BASE_URL=http://192.168.1.10:4000
```

## Actualización de ventas
- Al finalizar una venta se abre automáticamente la previsualización del detalle.
- En el módulo Ventas se agregó Historial de ventas con botón **Ver detalle**.
- El detalle muestra productos, cantidades, precios, subtotales, total, pagado, cambio y método de pago.
- Desde la previsualización se puede imprimir el comprobante.


## Mejoras profesionales agregadas

- Comprobante de venta en formato profesional con casillas, encabezado, logo, celular, dirección, número de comprobante/factura, cajero, método de pago, detalle de productos, totales, recibido y cambio.
- Previsualización del comprobante antes de imprimir.
- Impresión del comprobante con diseño limpio y profesional.
- Reportes PDF diario, semanal y mensual con casillas, encabezado de la tienda, resumen, métodos de pago, productos más vendidos y detalle de ventas.
- QR validable: el QR ya no se aprueba solo. Debe ser escaneado y confirmado desde el enlace del QR.

## Comando recomendado para QR desde celular

Reemplaza la IP por la IP real de tu computadora:

```bash
PUBLIC_BASE_URL=http://192.168.1.10:4000 docker compose up --build
```

En Windows PowerShell:

```powershell
$env:PUBLIC_BASE_URL="http://192.168.1.10:4000"
docker compose up --build
```
