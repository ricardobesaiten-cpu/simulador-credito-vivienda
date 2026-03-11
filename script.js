document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const inputSavings = document.getElementById('inputSavings');
    const inputPrequal = document.getElementById('inputPrequal');
    const inputMejoraSi = document.getElementById('inputMejoraSi');
    const generatePdfBtn = document.getElementById('generatePdfBtn');

    // Outputs
    const appliedSavingsDisplay = document.getElementById('appliedSavings');
    const commissionDisplay = document.getElementById('commission');
    const feeDisplay = document.getElementById('fee');
    const netAmountDisplay = document.getElementById('netAmount');

    // Constants
    // Constants
    const MAX_SAVINGS_CAP = 169039.02;
    // Commission and Fee are now dynamic based on input type

    // Currency Formatter Utility
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Format for Display (with spaces)
    const formatDisplay = (amount, isNegative = false) => {
        const formatted = new Intl.NumberFormat('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
        return `${isNegative ? '-$' : '$'} ${formatted}`;
    };

    // Real-time Currency Mask
    function maskCurrency(e) {
        let input = e.target;
        // Remove non digits
        let value = input.value.replace(/\D/g, "");

        if (value === "") {
            input.value = "";
            return;
        }

        // Treat as cents: 1234 -> 12.34
        let numberValue = parseInt(value, 10) / 100;

        let formatted = new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numberValue);

        input.value = "$ " + formatted;
    }

    // Helper to get raw float from masked string (e.g. "$ 1,234.56" -> 1234.56)
    function parseMaskedNumber(maskedValue) {
        if (!maskedValue) return 0;
        // Remove everything except numbers and dot
        return parseFloat(maskedValue.replace(/[^0-9.]/g, '')) || 0;
    }

    // Better Strategy for "Smart Input":
    // User types numbers. We format visual value with commas.
    function smartFormat(input) {
        let val = input.value.replace(/[^0-9.]/g, '');
        if (!val) return;

        const parts = val.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");

        // Limit decimal places
        if (parts[1] && parts[1].length > 2) parts[1] = parts[1].substring(0, 2);

        input.value = parts.join('.');
    }

    // Parse value from formatted input
    // Parse value from formatted input
    function parseLocaleNumber(stringNumber) {
        if (!stringNumber) return 0;
        return parseFloat(stringNumber.replace(/[^0-9.]/g, '')) || 0;
    }

    // State
    let activeInputId = null;

    function handleInput(e) {
        const target = e.target;

        // 1. Mutual Exclusion
        if (target.id === 'inputSavings') {
            if (activeInputId !== 'inputSavings') {
                inputPrequal.value = '';
                inputMejoraSi.value = '';
                activeInputId = 'inputSavings';
            }
        } else if (target.id === 'inputPrequal') {
            if (activeInputId !== 'inputPrequal') {
                inputSavings.value = '';
                inputMejoraSi.value = '';
                activeInputId = 'inputPrequal';
            }
        } else if (target.id === 'inputMejoraSi') {
            if (activeInputId !== 'inputMejoraSi') {
                inputSavings.value = '';
                inputPrequal.value = '';
                activeInputId = 'inputMejoraSi';
            }
        }

        // 2. Apply Mask
        maskCurrency(e);

        // Calculate
        calculate();
    }

    // Add simple blur formatter to make it pretty "$ 800,000.00"
    function handleBlur(e) {
        let val = parseLocaleNumber(e.target.value);
        if (val > 0) {
            let formatted = new Intl.NumberFormat('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(val);
            e.target.value = "$ " + formatted;
        }
    }

    function calculate() {
        let baseAmount = 0;
        let isSavings = false;
        let isMejoraSi = false;

        // Get value from active input
        if (activeInputId === 'inputSavings') {
            baseAmount = parseMaskedNumber(inputSavings.value);
            isSavings = true;
        } else if (activeInputId === 'inputPrequal') {
            baseAmount = parseMaskedNumber(inputPrequal.value);
            isSavings = false;
        } else if (activeInputId === 'inputMejoraSi') {
            baseAmount = parseMaskedNumber(inputMejoraSi.value);
            isMejoraSi = true;
        }

        // Default Values
        let commissionRate = 0.28;
        let fixedFee = 1800.00;
        let appliedSavings = 0;
        let savingsLabelText = 'Ahorro Aplicado (90%)';

        // Logic
        if (isMejoraSi) {
            // MejoraSí Specifics
            commissionRate = 0.35;
            fixedFee = 5500.00;
            appliedSavings = baseAmount * 0.90; // 90% of input
            savingsLabelText = 'Ahorro Aplicado (90%)';

            // Cap applies
            if (appliedSavings > MAX_SAVINGS_CAP) {
                appliedSavings = MAX_SAVINGS_CAP;
            }
        } else if (isSavings) {
            // Standard Savings
            appliedSavings = baseAmount * 0.90;
            // Cap applies
            if (appliedSavings > MAX_SAVINGS_CAP) {
                appliedSavings = MAX_SAVINGS_CAP;
            }
        } else {
            // Pre-qual input (90%)
            appliedSavings = baseAmount;
            // Cap applies
            if (appliedSavings > MAX_SAVINGS_CAP) {
                appliedSavings = MAX_SAVINGS_CAP;
            }
        }

        // VALIDATION: MINIMUM AMOUNT $30,000
        const MIN_AMOUNT = 30000.00;
        const resultsContent = document.getElementById('resultsContent');
        const minAmountError = document.getElementById('minAmountError');
        const generatePdfBtn = document.getElementById('generatePdfBtn');
        const commissionLabel = document.getElementById('commissionLabel');

        // Check if we have a valid amount to validate (Strict Rule: Must be >= 30,000)
        // Only validate if user has entered a value (> 0)
        if (appliedSavings > 0 && appliedSavings < MIN_AMOUNT) {
            // SHOW ERROR: Show error but KEEP PDF button enabled
            if (resultsContent) resultsContent.style.display = 'none';
            if (minAmountError) minAmountError.style.display = 'block';
            if (generatePdfBtn) generatePdfBtn.style.display = 'block'; // KEEP BUTTON VISIBLE
        } else {
            // SHOW RESULTS: Clean state
            if (resultsContent) resultsContent.style.display = 'block';
            if (minAmountError) minAmountError.style.display = 'none';
            if (generatePdfBtn) generatePdfBtn.style.display = 'block';
        }

        // Deductions
        let commission = appliedSavings * commissionRate;
        let fee = fixedFee;

        let netAmount = appliedSavings - commission - fee;
        if (netAmount < 0) netAmount = 0;

        // Display
        if (commissionLabel) {
            commissionLabel.textContent = `Comisión por Servicio (${(commissionRate * 100).toFixed(0)}%):`;
        }

        const appliedSavingsLabel = document.getElementById('appliedSavingsLabel');
        if (appliedSavingsLabel) {
            appliedSavingsLabel.textContent = savingsLabelText + ':';
        }

        appliedSavingsDisplay.textContent = formatDisplay(appliedSavings);
        commissionDisplay.textContent = formatDisplay(commission, true); // -$ ...
        feeDisplay.textContent = formatDisplay(fee, true); // -$ ...
        netAmountDisplay.textContent = formatDisplay(netAmount);

        return {
            appliedSavings,
            commission,
            fee,
            netAmount,
            activeInputId,
            rawBase: baseAmount,
            commissionRate,
            savingsLabelText,
            estimatedTotal: activeInputId === 'inputPrequal' ? (baseAmount / 0.90) : baseAmount
        };
    }

    // Listeners
    inputSavings.addEventListener('input', handleInput);
    inputPrequal.addEventListener('input', handleInput);
    inputMejoraSi.addEventListener('input', handleInput);

    // PDF 
    // Helper to Convert Image to Base64
    function getBase64Image(img) {
        var canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return canvas.toDataURL("image/png");
    }

    // PDF 
    generatePdfBtn.addEventListener('click', () => {
        const { appliedSavings, commission, fee, netAmount, activeInputId, rawBase, commissionRate, savingsLabelText, estimatedTotal } = calculate();
        const date = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Determinar producto
        let product = 'MEJORAVIT';
        let productFile = 'Mejoravit';
        if (activeInputId === 'inputMejoraSi') {
            product = 'MEJORASÍ';
            productFile = 'MejoraSi';
        }

        // 1. Header

        // Add Logo (Top)
        const logoImg = document.getElementById('appLogo');
        let logoHeight = 0;

        // Function to center logo
        // A4 Width = 210mm.
        // Logo target width = 60mm.
        // X = (210 - 60) / 2 = 75.
        const logoX = 75;
        const logoY = 10;
        const logoW = 60;
        const logoH = 20; // Maintain aspect ratio roughly

        if (logoImg && logoImg.complete && logoImg.naturalHeight !== 0) {
            try {
                const imgData = getBase64Image(logoImg);
                doc.addImage(imgData, 'PNG', logoX, logoY, logoW, logoH);
                logoHeight = 25;
            } catch (e) {
                // Fallback
                doc.setFontSize(18);
                doc.setTextColor(255, 0, 0);
                doc.text("CrediVit Naucalpan", 105, 20, null, null, "center");
                logoHeight = 15;
            }
        } else {
            // Fallback text
            doc.setFontSize(18);
            doc.setTextColor(255, 0, 0);
            doc.text("CrediVit Naucalpan", 105, 20, null, null, "center");
            logoHeight = 15;
        }

        // Title (Below Logo) - RED Color as requested
        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 0, 0); // #FF0000

        // Logo ends at Y=30. We want ~10px gap.
        // Let's place Title Baseline at Y=45.
        doc.text(`SIMULADOR DE CRÉDITO ${product}`, 105, 45, null, null, "center");

        doc.setFontSize(10);
        doc.setTextColor(100);
        // Date below title.
        doc.text(`Fecha: ${date}`, 105, 52, null, null, "center");

        let currentY = 65; // Start content lower to give breathing room

        // 2. Logic: Warning vs Table
        const MIN_AMOUNT_PDF = 30000.00;

        if (appliedSavings < MIN_AMOUNT_PDF) {
            // SHOW WARNING ONLY
            doc.setTextColor(255, 0, 0); // Red

            // P1 - Single Line forced
            doc.setFont("helvetica", "normal");
            doc.setFontSize(12); // Reduced to match web and ensure single line
            doc.text("El monto mínimo para procesar es de:", 105, currentY + 10, null, null, "center");

            // P2 (Amount) - Bold & Highlighted - Close to P1
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16); // High impact
            // Gap reduced: 10 -> 16 (6 units)
            doc.text("$ 30,000.00 (90%)", 105, currentY + 16, null, null, "center");

            // P3 - Close to P2
            doc.setFont("helvetica", "normal");
            doc.setFontSize(12);
            const p3Text = "Si tu cantidad es menor, consulta con tu líder para conocer el procedimiento especial.";
            const splitP3 = doc.splitTextToSize(p3Text, 160); // Wrap width
            // Gap reduced: 16 -> 24 (8 units)
            doc.text(splitP3, 105, currentY + 24, null, null, "center");

            currentY += 50; // Advance Y for disclaimer (reduced from 70)
        } else {
            // SHOW TABLE
            doc.autoTable({
                startY: currentY,
                head: [['Concepto', 'Monto']],
                body: [
                    ['Monto Ingresado (100%)', formatDisplay(estimatedTotal)],
                    [savingsLabelText, formatDisplay(appliedSavings)],
                    [`Comisión por Servicio (${(commissionRate * 100).toFixed(0)}%)`, formatDisplay(commission, true)],
                    ['Inscripción a Infonavit', formatDisplay(fee, true)],
                    // Monto Neto with Red Background and White text as visual highlight
                    [{ content: 'MONTO NETO DEL CLIENTE', styles: { fillColor: [255, 0, 0], textColor: 255, fontStyle: 'bold', halign: 'left' } }, formatDisplay(netAmount)]
                ],
                theme: 'grid',
                headStyles: {
                    fillColor: [255, 0, 0], // Red Header
                    textColor: 255,
                    fontStyle: 'bold'
                },
                columnStyles: {
                    0: { cellWidth: 120 },
                    1: { cellWidth: 60, halign: 'right' }
                }
            });
            currentY = doc.lastAutoTable.finalY + 20;
        }

        // 3. Disclaimer
        doc.setFontSize(9);
        doc.setTextColor(100); // Grey text for disclaimer
        doc.setFont("helvetica", "normal");
        const disclaimerText = "Nota Importante: Esta cotización es de carácter informativo y está sujeta a la validación final de documentos según las políticas vigentes de Credivit e Infonavit.";
        const splitText = doc.splitTextToSize(disclaimerText, 170);
        doc.text(splitText, 20, currentY);

        doc.save(`Cotizacion_CrediVit_Naucalpan_${productFile}.pdf`);
    });
});
