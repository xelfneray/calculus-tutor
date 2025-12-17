// PDF.js configuration
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

// Tab Navigation
document.querySelectorAll('.tab-btn').forEach(button => {
    button.addEventListener('click', () => {
        const tabName = button.getAttribute('data-tab');

        // Only switch tabs if data-tab attribute exists
        if (tabName) {
            // Remove active class from all tabs and buttons
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('active');
            });

            // Add active class to selected tab and button
            document.getElementById(tabName).classList.add('active');
            button.classList.add('active');
        }
    });
});

// Toggle integral bounds inputs
document.getElementById('integral-type')?.addEventListener('change', (e) => {
    const boundsInputs = document.getElementById('bounds-inputs');
    if (e.target.value === 'definite') {
        boundsInputs.style.display = 'block';
    } else {
        boundsInputs.style.display = 'none';
    }
});

// Derivative Calculator
function calculateDerivative() {
    const input = document.getElementById('derivative-input').value.trim();
    const variable = document.getElementById('derivative-var').value.trim() || 'x';
    const resultDiv = document.getElementById('derivative-result');

    if (!input) {
        resultDiv.innerHTML = '<div class="error">Lütfen bir fonksiyon girin.</div>';
        return;
    }

    try {
        const result = computeDerivative(input, variable);
        displayDerivativeResult(result, resultDiv);
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">Hata: ${error.message}</div>`;
    }
}

// Derivative computation engine
function computeDerivative(expr, variable) {
    const steps = [];
    let currentExpr = expr.replace(/\s/g, '');

    steps.push({
        description: 'Başlangıç ifadesi',
        expression: `f(${variable}) = ${formatExpression(expr)}`
    });

    // Parse and differentiate
    const terms = parseExpression(currentExpr);
    const derivatives = [];

    for (const term of terms) {
        const termDerivative = differentiateTerm(term, variable);
        derivatives.push(termDerivative);

        if (termDerivative.steps) {
            steps.push(...termDerivative.steps);
        }
    }

    const finalExpr = derivatives.map(d => d.result).filter(r => r !== '0').join(' + ').replace(/\+ -/g, '- ');

    steps.push({
        description: 'Nihai türev',
        expression: `f'(${variable}) = ${finalExpr || '0'}`
    });

    return {
        original: expr,
        derivative: finalExpr || '0',
        steps: steps
    };
}

// Parse expression into terms
function parseExpression(expr) {
    // Simple parser for basic expressions
    const terms = [];
    let currentTerm = '';
    let depth = 0;

    for (let i = 0; i < expr.length; i++) {
        const char = expr[i];

        if (char === '(') depth++;
        if (char === ')') depth--;

        if ((char === '+' || char === '-') && depth === 0 && currentTerm) {
            terms.push(currentTerm);
            currentTerm = char === '-' ? '-' : '';
        } else {
            currentTerm += char;
        }
    }

    if (currentTerm) terms.push(currentTerm);

    return terms;
}

// Differentiate a single term
function differentiateTerm(term, variable) {
    const steps = [];
    term = term.trim();

    // Constant
    if (!term.includes(variable)) {
        return {
            result: '0',
            steps: [{ description: `Sabit terim: ${term}`, expression: `d/d${variable}(${term}) = 0` }]
        };
    }

    // Power rule: x^n
    const powerMatch = term.match(new RegExp(`([+-]?\\d*)\\*?${variable}\\^([+-]?\\d+)`));
    if (powerMatch) {
        const coef = powerMatch[1] === '' || powerMatch[1] === '+' ? 1 :
            powerMatch[1] === '-' ? -1 : parseInt(powerMatch[1]);
        const power = parseInt(powerMatch[2]);
        const newCoef = coef * power;
        const newPower = power - 1;

        steps.push({
            description: `Kuvvet kuralı: d/d${variable}(${variable}^${power}) = ${power}${variable}^${power - 1}`,
            expression: `d/d${variable}(${coef === 1 ? '' : coef}${variable}^${power}) = ${newCoef}${variable}^${newPower}`
        });

        return {
            result: newPower === 0 ? `${newCoef}` :
                newPower === 1 ? `${newCoef}${variable}` :
                    `${newCoef}${variable}^${newPower}`,
            steps: steps
        };
    }

    // Simple variable with coefficient: ax
    const linearMatch = term.match(new RegExp(`([+-]?\\d*)\\*?${variable}$`));
    if (linearMatch) {
        const coef = linearMatch[1] === '' || linearMatch[1] === '+' ? 1 :
            linearMatch[1] === '-' ? -1 : parseInt(linearMatch[1]);

        steps.push({
            description: `Doğrusal terim: d/d${variable}(${coef}${variable}) = ${coef}`,
            expression: `d/d${variable}(${coef === 1 ? '' : coef}${variable}) = ${coef}`
        });

        return {
            result: `${coef}`,
            steps: steps
        };
    }

    // Trigonometric functions
    if (term.includes('sin')) {
        const match = term.match(/sin\(([^)]+)\)/);
        if (match) {
            steps.push({
                description: `Trigonometrik kural: d/d${variable}(sin(${variable})) = cos(${variable})`,
                expression: `d/d${variable}(sin(${variable})) = cos(${variable})`
            });
            return { result: `cos(${variable})`, steps: steps };
        }
    }

    if (term.includes('cos')) {
        const match = term.match(/cos\(([^)]+)\)/);
        if (match) {
            steps.push({
                description: `Trigonometrik kural: d/d${variable}(cos(${variable})) = -sin(${variable})`,
                expression: `d/d${variable}(cos(${variable})) = -sin(${variable})`
            });
            return { result: `-sin(${variable})`, steps: steps };
        }
    }

    // Exponential
    if (term.includes('e^')) {
        steps.push({
            description: `Üstel kural: d/d${variable}(e^${variable}) = e^${variable}`,
            expression: `d/d${variable}(e^${variable}) = e^${variable}`
        });
        return { result: `e^${variable}`, steps: steps };
    }

    // Logarithm
    if (term.includes('ln')) {
        steps.push({
            description: `Logaritma kuralı: d/d${variable}(ln(${variable})) = 1/${variable}`,
            expression: `d/d${variable}(ln(${variable})) = 1/${variable}`
        });
        return { result: `1/${variable}`, steps: steps };
    }

    // Default: return symbolic derivative
    return {
        result: `d/d${variable}(${term})`,
        steps: [{ description: 'Genel türev', expression: `d/d${variable}(${term})` }]
    };
}

// Integral Calculator
function calculateIntegral() {
    const input = document.getElementById('integral-input').value.trim();
    const variable = document.getElementById('integral-var').value.trim() || 'x';
    const type = document.getElementById('integral-type').value;
    const resultDiv = document.getElementById('integral-result');

    if (!input) {
        resultDiv.innerHTML = '<div class="error">Lütfen bir fonksiyon girin.</div>';
        return;
    }

    try {
        if (type === 'definite') {
            const lower = document.getElementById('lower-bound').value.trim();
            const upper = document.getElementById('upper-bound').value.trim();

            if (!lower || !upper) {
                resultDiv.innerHTML = '<div class="error">Lütfen alt ve üst sınırları girin.</div>';
                return;
            }

            const result = computeDefiniteIntegral(input, variable, parseFloat(lower), parseFloat(upper));
            displayIntegralResult(result, resultDiv, true);
        } else {
            const result = computeIndefiniteIntegral(input, variable);
            displayIntegralResult(result, resultDiv, false);
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error">Hata: ${error.message}</div>`;
    }
}

// Indefinite integral computation
function computeIndefiniteIntegral(expr, variable) {
    const steps = [];
    let currentExpr = expr.replace(/\s/g, '');

    steps.push({
        description: 'Başlangıç ifadesi',
        expression: `∫(${formatExpression(expr)}) d${variable}`
    });

    const terms = parseExpression(currentExpr);
    const integrals = [];

    for (const term of terms) {
        const termIntegral = integrateTerm(term, variable);
        integrals.push(termIntegral);

        if (termIntegral.steps) {
            steps.push(...termIntegral.steps);
        }
    }

    const finalExpr = integrals.map(i => i.result).join(' + ').replace(/\+ -/g, '- ') + ' + C';

    steps.push({
        description: 'Nihai integral (integral sabiti C eklendi)',
        expression: `∫(${formatExpression(expr)}) d${variable} = ${finalExpr}`
    });

    return {
        original: expr,
        integral: finalExpr,
        steps: steps
    };
}

// Integrate a single term
function integrateTerm(term, variable) {
    const steps = [];
    term = term.trim();

    // Constant
    if (!term.includes(variable)) {
        const constant = term === '' ? 1 : parseFloat(term) || 1;
        steps.push({
            description: `Sabit terim: ∫${term} d${variable} = ${term}${variable}`,
            expression: `∫${term} d${variable} = ${term}${variable}`
        });
        return { result: `${term}${variable}`, steps: steps };
    }

    // Power rule: x^n
    const powerMatch = term.match(new RegExp(`([+-]?\\d*)\\*?${variable}\\^([+-]?\\d+)`));
    if (powerMatch) {
        const coef = powerMatch[1] === '' || powerMatch[1] === '+' ? 1 :
            powerMatch[1] === '-' ? -1 : parseFloat(powerMatch[1]);
        const power = parseFloat(powerMatch[2]);

        if (power === -1) {
            steps.push({
                description: `Özel durum: ∫${variable}^(-1) d${variable} = ln|${variable}|`,
                expression: `∫${coef}/${variable} d${variable} = ${coef}ln|${variable}|`
            });
            return { result: `${coef}ln|${variable}|`, steps: steps };
        }

        const newPower = power + 1;
        const newCoef = coef / newPower;

        steps.push({
            description: `Kuvvet kuralı: ∫${variable}^${power} d${variable} = ${variable}^${power + 1}/${power + 1}`,
            expression: `∫${coef}${variable}^${power} d${variable} = ${newCoef.toFixed(2)}${variable}^${newPower}`
        });

        return {
            result: `${newCoef.toFixed(2)}${variable}^${newPower}`,
            steps: steps
        };
    }

    // Simple variable: ax
    const linearMatch = term.match(new RegExp(`([+-]?\\d*)\\*?${variable}$`));
    if (linearMatch) {
        const coef = linearMatch[1] === '' || linearMatch[1] === '+' ? 1 :
            linearMatch[1] === '-' ? -1 : parseFloat(linearMatch[1]);
        const result = coef / 2;

        steps.push({
            description: `Doğrusal terim: ∫${coef}${variable} d${variable} = ${result}${variable}^2`,
            expression: `∫${coef}${variable} d${variable} = ${result}${variable}^2`
        });

        return { result: `${result}${variable}^2`, steps: steps };
    }

    // Trigonometric
    if (term.includes('sin')) {
        steps.push({
            description: `Trigonometrik: ∫sin(${variable}) d${variable} = -cos(${variable})`,
            expression: `∫sin(${variable}) d${variable} = -cos(${variable})`
        });
        return { result: `-cos(${variable})`, steps: steps };
    }

    if (term.includes('cos')) {
        steps.push({
            description: `Trigonometrik: ∫cos(${variable}) d${variable} = sin(${variable})`,
            expression: `∫cos(${variable}) d${variable} = sin(${variable})`
        });
        return { result: `sin(${variable})`, steps: steps };
    }

    // Exponential
    if (term.includes('e^')) {
        steps.push({
            description: `Üstel: ∫e^${variable} d${variable} = e^${variable}`,
            expression: `∫e^${variable} d${variable} = e^${variable}`
        });
        return { result: `e^${variable}`, steps: steps };
    }

    return {
        result: `∫(${term}) d${variable}`,
        steps: [{ description: 'Genel integral', expression: `∫(${term}) d${variable}` }]
    };
}

// Definite integral computation
function computeDefiniteIntegral(expr, variable, lower, upper) {
    const indefinite = computeIndefiniteIntegral(expr, variable);
    const steps = [...indefinite.steps];

    // For simple demonstration, we'll show the evaluation
    steps.push({
        description: `Belirli integral için sınırları uygula: [${lower}, ${upper}]`,
        expression: `[${indefinite.integral.replace(' + C', '')}] değerlendirildi`
    });

    return {
        original: expr,
        integral: indefinite.integral.replace(' + C', ''),
        lower: lower,
        upper: upper,
        steps: steps,
        value: 'Sayısal değerlendirme için gelişmiş hesaplama gereklidir'
    };
}

// Display derivative result
function displayDerivativeResult(result, container) {
    let html = '<div class="solution-container">';
    html += '<h3>Çözüm Adımları</h3>';

    result.steps.forEach((step, index) => {
        html += `
            <div class="step">
                <span class="step-number">${index + 1}</span>
                <div class="step-content">
                    <div><strong>${step.description}</strong></div>
                    <div class="math-expression">${step.expression}</div>
                </div>
            </div>
        `;
    });

    html += `
        <div style="margin-top: var(--spacing-lg); padding: var(--spacing-md); background: rgba(99, 102, 241, 0.1); border-radius: var(--radius-md);">
            <strong style="color: var(--primary-light);">Sonuç:</strong>
            <div class="math-expression" style="font-size: 1.1rem; margin-top: var(--spacing-xs);">
                f'(x) = ${result.derivative}
            </div>
        </div>
    `;

    html += '</div>';
    container.innerHTML = html;
}

// Display integral result
function displayIntegralResult(result, container, isDefinite) {
    let html = '<div class="solution-container">';
    html += '<h3>Çözüm Adımları</h3>';

    result.steps.forEach((step, index) => {
        html += `
            <div class="step">
                <span class="step-number">${index + 1}</span>
                <div class="step-content">
                    <div><strong>${step.description}</strong></div>
                    <div class="math-expression">${step.expression}</div>
                </div>
            </div>
        `;
    });

    html += `
        <div style="margin-top: var(--spacing-lg); padding: var(--spacing-md); background: rgba(99, 102, 241, 0.1); border-radius: var(--radius-md);">
            <strong style="color: var(--primary-light);">Sonuç:</strong>
            <div class="math-expression" style="font-size: 1.1rem; margin-top: var(--spacing-xs);">
                ${isDefinite ? `∫[${result.lower}, ${result.upper}] = ${result.value}` : result.integral}
            </div>
        </div>
    `;

    html += '</div>';
    container.innerHTML = html;
}

// Problem Solver functions
function switchInputMethod(method) {
    const latexSection = document.getElementById('latex-input-section');
    const uploadSection = document.getElementById('file-upload-section');

    if (method === 'latex') {
        latexSection.style.display = 'block';
        uploadSection.style.display = 'none';
    } else {
        latexSection.style.display = 'none';
        uploadSection.style.display = 'block';
    }
}

function solveProblem() {
    const latexInput = document.getElementById('latex-input').value.trim();
    const problemType = document.getElementById('problem-type').value;
    const resultDiv = document.getElementById('solver-result');

    if (!latexInput) {
        resultDiv.innerHTML = '<div class="error">Lütfen bir LaTeX ifadesi girin.</div>';
        return;
    }

    // Parse LaTeX and route to appropriate solver
    let html = '<div class="solution-container">';
    html += '<h3>LaTeX İfadesi İşleniyor</h3>';
    html += `<div class="math-expression">${latexInput}</div>`;
    html += `<div style="margin-top: var(--spacing-md); color: var(--text-secondary);">`;
    html += `Problem türü: <strong>${getProblemTypeName(problemType)}</strong><br>`;
    html += `Bu özellik geliştirilme aşamasındadır. Şimdilik Türev veya İntegral sekmelerini kullanabilirsiniz.`;
    html += `</div></div>`;

    resultDiv.innerHTML = html;

    // Render LaTeX if KaTeX is available
    if (window.katex) {
        setTimeout(() => {
            renderMathInElement(resultDiv, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                ]
            });
        }, 100);
    }
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileName = document.getElementById('file-name');
    const preview = document.getElementById('file-preview');
    const previewContent = document.getElementById('preview-content');

    fileName.textContent = file.name;

    // Show preview for images
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewContent.innerHTML = `<img src="${e.target.result}" style="max-width: 100%; border-radius: var(--radius-md);" alt="Preview">`;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
        previewContent.innerHTML = '<div class="success">✓ PDF dosyası yüklendi. İşleme hazır.</div>';
        preview.style.display = 'block';
    }
}

async function processUploadedFile() {
    const fileInput = document.getElementById('file-input');
    const file = fileInput.files[0];
    const resultDiv = document.getElementById('solver-result');

    if (!file) {
        resultDiv.innerHTML = '<div class="error">Lütfen önce bir dosya yükleyin.</div>';
        return;
    }

    // Show loading state
    resultDiv.innerHTML = `
        <div class="solution-container">
            <h3>Görsel İşleniyor... <span class="loading"></span></h3>
            <div style="color: var(--text-secondary);">
                OCR ile metin çıkarılıyor. Bu işlem birkaç saniye sürebilir.
            </div>
        </div>
    `;

    try {
        let imageToProcess = file;

        // Handle PDF files - convert to image first
        if (file.type === 'application/pdf') {
            imageToProcess = await convertPDFToImage(file, resultDiv);
            if (!imageToProcess) {
                return; // Error already displayed in convertPDFToImage
            }
        } else if (!file.type.startsWith('image/')) {
            resultDiv.innerHTML = `
                <div class="solution-container">
                    <h3>Desteklenmeyen Dosya Türü</h3>
                    <div class="error">
                        Sadece görsel (PNG/JPG) ve PDF dosyaları desteklenmektedir.
                    </div>
                </div>
            `;
            return;
        }

        // Perform OCR using Tesseract.js
        const result = await Tesseract.recognize(
            imageToProcess,
            'eng',
            {
                logger: info => {
                    if (info.status === 'recognizing text') {
                        const progress = Math.round(info.progress * 100);
                        resultDiv.innerHTML = `
                            <div class="solution-container">
                                <h3>Metin Tanınıyor... ${progress}% <span class="loading"></span></h3>
                                <div style="color: var(--text-secondary);">
                                    OCR işlemi devam ediyor...
                                </div>
                            </div>
                        `;
                    }
                }
            }
        );

        const extractedText = result.data.text;

        if (!extractedText.trim()) {
            resultDiv.innerHTML = `
                <div class="solution-container">
                    <h3>Metin Bulunamadı</h3>
                    <div class="error">
                        Görselden metin çıkarılamadı. Lütfen daha net bir görsel kullanın veya LaTeX girişi yapın.
                    </div>
                </div>
            `;
            return;
        }

        // Try to parse mathematical expression from extracted text
        const mathExpression = parseMathFromText(extractedText);

        // Display results
        let html = '<div class="solution-container">';
        html += '<h3>✅ OCR Tamamlandı</h3>';

        html += '<div style="margin-bottom: var(--spacing-md);">';
        html += '<strong style="color: var(--primary-light);">Çıkarılan Metin:</strong>';
        html += `<div style="padding: var(--spacing-sm); background: rgba(15, 23, 42, 0.5); border-radius: var(--radius-sm); margin-top: var(--spacing-xs); color: var(--text-secondary); white-space: pre-wrap;">${extractedText}</div>`;
        html += '</div>';

        if (mathExpression) {
            html += '<div style="margin-bottom: var(--spacing-md);">';
            html += '<strong style="color: var(--accent-light);">Algılanan Matematiksel İfade:</strong>';
            html += `<div class="math-expression" style="margin-top: var(--spacing-xs);">${mathExpression}</div>`;
            html += '</div>';

            html += '<div style="display: flex; gap: var(--spacing-sm); flex-wrap: wrap;">';
            html += `<button class="btn" onclick="solveExtractedExpression('${mathExpression.replace(/'/g, "\\'")}', 'derivative')">Türevini Al</button>`;
            html += `<button class="btn" onclick="solveExtractedExpression('${mathExpression.replace(/'/g, "\\'")}', 'integral')">İntegralini Al</button>`;
            html += `<button class="btn btn-secondary" onclick="copyToLatexInput('${mathExpression.replace(/'/g, "\\'")}')">LaTeX'e Kopyala</button>`;
            html += '</div>';
        } else {
            html += '<div class="error">';
            html += 'Matematiksel ifade otomatik olarak algılanamadı. Yukarıdaki metni kontrol edip manuel olarak girin.';
            html += '</div>';
        }

        html += '</div>';
        resultDiv.innerHTML = html;

    } catch (error) {
        console.error('OCR Error:', error);
        resultDiv.innerHTML = `
            <div class="solution-container">
                <h3>Hata Oluştu</h3>
                <div class="error">
                    OCR işlemi sırasında bir hata oluştu: ${error.message}
                    <br><br>
                    Lütfen başka bir görsel deneyin veya LaTeX girişi kullanın.
                </div>
            </div>
        `;
    }
}

// Parse mathematical expressions from OCR text
function parseMathFromText(text) {
    // Clean up common OCR mistakes
    let cleaned = text
        .replace(/\s+/g, ' ')
        .replace(/[""]/g, '')
        .trim();

    // Look for common mathematical patterns
    // Handle fractions: d/dx, dy/dx, etc.
    if (cleaned.match(/d\/d[a-z]/i)) {
        return cleaned;
    }

    // Handle integrals
    if (cleaned.match(/∫|integral|int/i)) {
        return cleaned.replace(/integral/gi, '∫').replace(/int/gi, '∫');
    }

    // Look for polynomial expressions: x^2, x², etc.
    const polyMatch = cleaned.match(/[a-z][0-9²³⁴⁵⁶⁷⁸⁹⁰\^]+/i);
    if (polyMatch) {
        // Convert superscript numbers to caret notation
        let expr = cleaned
            .replace(/²/g, '^2')
            .replace(/³/g, '^3')
            .replace(/⁴/g, '^4')
            .replace(/⁵/g, '^5');
        return expr;
    }

    // Look for basic expressions with x
    if (cleaned.match(/[a-z][\+\-\*\/\^0-9\s()]+/i)) {
        return cleaned;
    }

    return null;
}

// Solve extracted expression
function solveExtractedExpression(expression, type) {
    if (type === 'derivative') {
        // Switch to derivatives tab
        document.querySelector('[data-tab="derivatives"]').click();
        // Fill in the input
        document.getElementById('derivative-input').value = expression;
        // Scroll to derivatives section
        document.getElementById('derivatives').scrollIntoView({ behavior: 'smooth' });
        // Highlight the input
        setTimeout(() => {
            document.getElementById('derivative-input').focus();
            document.getElementById('derivative-input').style.border = '2px solid var(--accent)';
            setTimeout(() => {
                document.getElementById('derivative-input').style.border = '';
            }, 2000);
        }, 500);
    } else if (type === 'integral') {
        // Switch to integrals tab
        document.querySelector('[data-tab="integrals"]').click();
        // Fill in the input
        document.getElementById('integral-input').value = expression;
        // Scroll to integrals section
        document.getElementById('integrals').scrollIntoView({ behavior: 'smooth' });
        // Highlight the input
        setTimeout(() => {
            document.getElementById('integral-input').focus();
            document.getElementById('integral-input').style.border = '2px solid var(--accent)';
            setTimeout(() => {
                document.getElementById('integral-input').style.border = '';
            }, 2000);
        }, 500);
    }
}

// Copy to LaTeX input
function copyToLatexInput(expression) {
    document.getElementById('latex-input').value = expression;
    document.getElementById('latex-input').focus();
    document.getElementById('latex-input').style.border = '2px solid var(--accent)';
    setTimeout(() => {
        document.getElementById('latex-input').style.border = '';
    }, 2000);
}

// Helper functions
function formatExpression(expr) {
    return expr.replace(/\*/g, '·');
}

function getProblemTypeName(type) {
    const names = {
        'derivative': 'Türev',
        'integral': 'İntegral',
        'limit': 'Limit',
        'other': 'Diğer'
    };
    return names[type] || type;
}

// Convert PDF to image using PDF.js
async function convertPDFToImage(pdfFile, resultDiv) {
    try {
        // Read PDF file
        const arrayBuffer = await pdfFile.arrayBuffer();

        // Load PDF document
        resultDiv.innerHTML = `
            <div class="solution-container">
                <h3>PDF Yükleniyor... <span class="loading"></span></h3>
                <div style="color: var(--text-secondary);">
                    PDF dosyası işleniyor...
                </div>
            </div>
        `;

        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        // Get first page
        resultDiv.innerHTML = `
            <div class="solution-container">
                <h3>PDF Sayfası Render Ediliyor... <span class="loading"></span></h3>
                <div style="color: var(--text-secondary);">
                    İlk sayfa görsel formatına dönüştürülüyor...
                </div>
            </div>
        `;

        const page = await pdf.getPage(1);

        // Set scale for better quality
        const scale = 2.0;
        const viewport = page.getViewport({ scale: scale });

        // Create canvas
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Render PDF page to canvas
        await page.render({
            canvasContext: context,
            viewport: viewport
        }).promise;

        // Convert canvas to blob
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) {
                    resultDiv.innerHTML = `
                        <div class="solution-container">
                            <h3>PDF Dönüştürüldü ✓</h3>
                            <div style="color: var(--text-secondary);">
                                Şimdi OCR ile metin çıkarılıyor...
                            </div>
                        </div>
                    `;
                    resolve(blob);
                } else {
                    reject(new Error('Canvas to Blob dönüşümü başarısız'));
                }
            }, 'image/png');
        });

    } catch (error) {
        console.error('PDF conversion error:', error);
        resultDiv.innerHTML = `
            <div class="solution-container">
                <h3>PDF Dönüştürme Hatası</h3>
                <div class="error">
                    PDF dosyası görsel formatına dönüştürülemedi: ${error.message}
                    <br><br>
                    Lütfen PDF'in geçerli olduğundan emin olun veya başka bir dosya deneyin.
                </div>
            </div>
        `;
        return null;
    }
}

// Initialize KaTeX rendering on page load
window.addEventListener('load', () => {
    if (window.renderMathInElement) {
        renderMathInElement(document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false },
                { left: '\\(', right: '\\)', display: false },
                { left: '\\[', right: '\\]', display: true }
            ]
        });
    }
});
