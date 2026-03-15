// script.js

// Estado global para guardar las cotizaciones y evitar múltiples llamadas
const rates = {
    usd: { compra: 0, venta: 0 },
    clp: { compra: 0, venta: 0 }
};

// Formateador de moneda (ARS)
const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'MXN', // Using generic symbol $, explicitly 'es-AR' locales usually work well with ARS but let's manual append
        minimumFractionDigits: 2,
    }).format(value).replace('MXN', '$').replace('ARS', '$');
};

// Formato de fecha
const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute:'2-digit' }) + ' hs';
};

// Elementos del DOM
const el = {
    loader: document.getElementById('loader'),
    dashboard: document.getElementById('dashboard'),
    calculator: document.getElementById('calculator'),
    errorMsg: document.getElementById('errorMsg'),
    
    // Cards
    usdCompra: document.getElementById('usdCompra'),
    usdVenta: document.getElementById('usdVenta'),
    usdDate: document.getElementById('usdDate'),
    clpCompra: document.getElementById('clpCompra'),
    clpVenta: document.getElementById('clpVenta'),
    clpDate: document.getElementById('clpDate'),
    
    // Calc
    calcAmount: document.getElementById('calcAmount'),
    calcCurrency: document.getElementById('calcCurrency'),
    calcType: document.getElementById('calcType'),
    calcResult: document.getElementById('calcResult'),
    
    // Result containers
    singleResultContainer: document.getElementById('singleResultContainer'),
    dualResultContainer: document.getElementById('dualResultContainer'),
    calcResultUSD: document.getElementById('calcResultUSD'),
    calcResultCLP: document.getElementById('calcResultCLP'),
    
    // Theme
    themeToggle: document.getElementById('themeToggle'),
    sunIcon: document.getElementById('sunIcon'),
    moonIcon: document.getElementById('moonIcon'),
};

// Manejo del Theme (Dark/Light mode)
const setupTheme = () => {
    // Check localStorage or system preference
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        el.moonIcon.classList.remove('hidden');
        el.sunIcon.classList.add('hidden');
    } else {
        document.documentElement.classList.remove('dark');
        el.sunIcon.classList.remove('hidden');
        el.moonIcon.classList.add('hidden');
    }

    el.themeToggle.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        const isDark = document.documentElement.classList.contains('dark');
        
        // Update local storage
        localStorage.theme = isDark ? 'dark' : 'light';
        
        // Update icon visually
        if (isDark) {
            el.sunIcon.classList.add('hidden');
            el.moonIcon.classList.remove('hidden');
        } else {
            el.moonIcon.classList.add('hidden');
            el.sunIcon.classList.remove('hidden');
        }
    });
};

// Obtener datos de la API
const fetchRates = async () => {
    try {
        const [usdResponse, clpResponse] = await Promise.all([
            fetch('https://dolarapi.com/v1/dolares/oficial'),
            fetch('https://dolarapi.com/v1/cotizaciones/clp')
        ]);

        if (!usdResponse.ok || !clpResponse.ok) {
            throw new Error('Error al obtener los datos de la API.');
        }

        const usdData = await usdResponse.json();
        const clpData = await clpResponse.json();

        // Almacenar en estado
        rates.usd.compra = usdData.compra;
        rates.usd.venta = usdData.venta;
        
        rates.clp.compra = clpData.compra;
        rates.clp.venta = clpData.venta;

        // Visualizar en UI
        el.usdCompra.textContent = formatCurrency(rates.usd.compra);
        el.usdVenta.textContent = formatCurrency(rates.usd.venta);
        el.usdDate.textContent = "Ult. Act: " + formatDate(usdData.fechaActualizacion);

        el.clpCompra.textContent = formatCurrency(rates.clp.compra);
        el.clpVenta.textContent = formatCurrency(rates.clp.venta);
        el.clpDate.textContent = "Ult. Act: " + formatDate(clpData.fechaActualizacion);

        // Mostrar UI, Ocultar Loader
        el.loader.classList.add('hidden');
        el.dashboard.classList.remove('hidden');
        el.calculator.classList.remove('hidden');
        
        // Add animation classes once loaded
        el.dashboard.classList.add('animate-fade-in');
        el.calculator.classList.add('animate-fade-in');

        // Ejecutar calculo inicial
        calculateResult();

    } catch (error) {
        console.error("Error fetching rates:", error);
        el.loader.classList.add('hidden');
        el.errorMsg.textContent = "Ocurrió un error al obtener las cotizaciones. Intenta recargar la página.";
        el.errorMsg.classList.remove('hidden');
    }
};

// Logica de la calculadora
const calculateResult = () => {
    const amount = parseFloat(el.calcAmount.value) || 0;
    const currency = el.calcCurrency.value; // 'usd', 'clp' o 'ars'
    const type = el.calcType.value; // 'compra' o 'venta'

    const formatter = new Intl.NumberFormat('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    if (currency === 'ars') {
        // Conversión INVERSA: Tengo ARS, quiero ver cuantos USD y CLP son.
        // Se divide por la cotización (amount / rate)
        const rateUSD = rates.usd[type];
        const rateCLP = rates.clp[type];

        const resultUSD = rateUSD > 0 ? amount / rateUSD : 0;
        const resultCLP = rateCLP > 0 ? amount / rateCLP : 0;

        el.calcResultUSD.textContent = formatter.format(resultUSD);
        el.calcResultCLP.textContent = formatter.format(resultCLP);

        // Mostrar Dual, ocultar Simple
        el.singleResultContainer.classList.add('hidden');
        el.singleResultContainer.classList.remove('flex');
        
        el.dualResultContainer.classList.remove('hidden');
        el.dualResultContainer.classList.add('flex');
    } else {
        // Conversión NORMAL: Tengo Moneda Extranjera, quiero ver cuantos ARS son.
        // Se multiplica por la cotización (amount * rate)
        const conversionRate = rates[currency][type];
        const result = amount * conversionRate;
        
        el.calcResult.textContent = formatter.format(result);

        // Mostrar Simple, ocultar Dual
        el.dualResultContainer.classList.add('hidden');
        el.dualResultContainer.classList.remove('flex');

        el.singleResultContainer.classList.remove('hidden');
        el.singleResultContainer.classList.add('flex');
    }
};

// Event Listeners para la calculadora
const setupCalculator = () => {
    // Escuchar inputs en los diferentes controles
    el.calcAmount.addEventListener('input', calculateResult);
    el.calcCurrency.addEventListener('change', calculateResult);
    el.calcType.addEventListener('change', calculateResult);
};

// Initialize app
const init = () => {
    setupTheme();
    setupCalculator();
    fetchRates();
    
    // Auto-refresh data every 5 minutes
    setInterval(fetchRates, 5 * 60 * 1000);
};

// Arrancar cuando cargue el DOM
document.addEventListener('DOMContentLoaded', init);
