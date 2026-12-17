# Cómo ejecutar el restaurante Sazón

El panel de React y la API de Express se inician juntos con Node.js. PostgreSQL debe estar en ejecución antes de arrancar el servidor.

## Arranque habitual

Si ya configuraste el proyecto, abre una terminal en la raíz del repositorio (`Proyecto_Pruebas_P1`) y ejecuta estos comandos. Si ya estás en la carpeta que contiene `server.js`, omite el primer comando.

```bash
cd Proyecto_P1_Pruebas
node server.js
```

Cuando aparezca el mensaje `Restaurante en http://localhost:3000`, abre [el panel del restaurante](http://localhost:3000). Mantén la terminal abierta mientras uses el programa. Para detenerlo, presiona **Ctrl + C**.

También puedes iniciar el programa con `npm start`. Si editas los componentes de React o el archivo `.env`, reinicia el servidor y recarga la página.

## Inicio de sesión

Al abrir el restaurante por primera vez, usa estas credenciales de demostración.

- **Usuario** `admin`
- **Contraseña** `prueba123`

Pulsa **Entrar** para abrir el panel de Clientes. Usa **Salir** en la barra superior para cerrar la sesión. El servidor busca la cuenta en `public.usuario` de PostgreSQL y comprueba el hash scrypt de la contraseña. La sesión se guarda en memoria.

Si ya tenías una base instalada, ejecuta `npm run db:setup` desde `Proyecto_P1_Pruebas` para agregar la tabla y la cuenta inicial. Responde **n** cuando el asistente pregunte por los datos de ejemplo del restaurante. El esquema conserva los registros existentes y las credenciales de una cuenta `admin` ya creada.

## Si Git Bash no encuentra Node.js

Si al ejecutar `node server.js` aparece `bash: node: command not found`, comprueba si Git Bash encuentra el comando y si Node.js está instalado en la ubicación habitual de Windows.

```bash
command -v node
"/c/Program Files/nodejs/node.exe" --version
```

Si el primer comando no muestra una ruta y el segundo muestra una versión, agrega la carpeta de Node.js al `PATH` de esa terminal.

```bash
export PATH="/c/Program Files/nodejs:$PATH"
node --version
npm --version
```

Después, desde `Proyecto_P1_Pruebas`, ejecuta `node server.js`. El cambio de `PATH` se aplica a la terminal actual. Si instalaste Node.js en otra carpeta, usa la ruta de esa instalación.

## Primera instalación

Necesitas Node.js con npm y PostgreSQL. El proyecto se probó con Node.js 24. Abre la terminal en la raíz del repositorio.

### 1. Instala las dependencias

```bash
cd Proyecto_P1_Pruebas
npm install
```

Ejecuta los pasos restantes desde esta misma carpeta.

### 2. Configura la conexión

Si ya tienes un archivo `.env`, conserva su configuración. Para una instalación nueva, duplica `.env.example` en la misma carpeta, cambia el nombre de la copia a `.env` y ajusta los valores a tu instalación de PostgreSQL.

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=restaurante_db
DB_USER=postgres
DB_PASSWORD=tu_contraseña
PORT=3000
IVA_RATE=0.15
```

Reemplaza `tu_contraseña` por la contraseña del usuario de PostgreSQL. El puerto `DB_PORT` corresponde a la base de datos y `PORT` al panel y la API.

### 3. Prepara la base de datos

Inicia el servicio de PostgreSQL y ejecuta el siguiente comando. Para una instalación nueva, usa un usuario que pueda crear bases de datos.

```bash
npm run db:setup
```

El asistente crea la base si hace falta, aplica el esquema y agrega la cuenta `admin` si falta. Cuando pregunte si deseas insertar datos de ejemplo, escribe **s** para cargar los registros de muestra del restaurante o **n** para omitirlos. Carga los ejemplos una sola vez para evitar duplicar platos.

### 4. Inicia el programa

```bash
node server.js
```

Abre [http://localhost:3000](http://localhost:3000). Si cambiaste `PORT`, usa el puerto que aparece en la terminal.

## Cómo crear la primera factura

1. En **Clientes**, registra un cliente.
2. En **Platos**, crea un plato con categoría y precio.
3. En **Métodos de pago**, registra una opción, por ejemplo, Efectivo.
4. En **Facturas**, pulsa **Nueva factura** y selecciona el cliente, el método de pago, el plato y la cantidad.
5. Revisa el subtotal, el IVA y el total. Pulsa **Guardar** y abre la factura con el icono del ojo para consultar el detalle.
