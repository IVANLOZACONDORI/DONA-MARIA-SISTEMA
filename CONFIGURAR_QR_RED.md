# Configurar QR para escaneo desde celular

Para que el QR funcione con un celular real, el celular debe poder abrir la API de la computadora.

1. Conecta la computadora y el celular a la misma red WiFi.
2. Busca la IP de la computadora. En Windows puedes usar:

```bash
ipconfig
```

Ejemplo de IP: `192.168.1.10`

3. Levanta el sistema indicando esa IP:

```bash
PUBLIC_BASE_URL=http://192.168.1.10:4000 docker compose up --build
```

4. Abre el sistema en la computadora:

```text
http://localhost:8080
```

5. En una venta con método QR, el sistema queda en espera. Cuando el cliente escanea el QR y confirma en el celular, el sistema cambia a **Pago con éxito** y recién permite finalizar la venta.
