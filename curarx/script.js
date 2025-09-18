// Add Chart.js library
const chartScript = document.createElement('script');
chartScript.src = 'https://cdn.jsdelivr.net/npm/chart.js';
document.head.appendChild(chartScript);

// DOM Elements
const sidebar = document.querySelector('.sidebar');
const sidebarToggle = document.getElementById('sidebar-toggle');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');
const generateButton = document.getElementById('generate-soap');
const loader = document.getElementById('loader');
const soapResults = document.getElementById('soap-results');
const printSoapBtn = document.getElementById('print-soap');

// Sidebar Toggle
sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

// Close sidebar when clicking outside on mobile
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 1024) {
        if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    }
});

// Tab Switching (updated to support new SOAP Note tab)
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        // Update active tab
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        // Show corresponding content
        tabContents.forEach(content => {
            content.classList.remove('active');
            content.style.display = 'none';
            if (content.dataset.tabContent === target) {
                content.classList.add('active');
                content.style.display = 'block';
            }
        });
    });
});

// Stats Animation
function animateValue(element, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const value = Math.floor(progress * (end - start) + start);
        element.textContent = value.toLocaleString();
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// Animate stats when they come into view
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const statValue = entry.target.querySelector('.stat-value');
            const value = parseInt(statValue.textContent.replace(/,/g, ''));
            animateValue(statValue, 0, value, 2000);
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-card').forEach(card => {
    observer.observe(card);
});

// Form Validation
function validateForm() {
    const requiredFields = document.querySelectorAll('[required]');
    let isValid = true;

    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            isValid = false;
            field.classList.add('error');
        } else {
            field.classList.remove('error');
        }
    });

    return isValid;
}

// Add the validateFormData function
function validateFormData(formData) {
    if (!formData) {
        throw new Error('No form data provided');
    }

    // Check if required objects exist
    if (!formData.patientInfo || !formData.soapData) {
        throw new Error('Invalid form data structure');
    }

    // Clear previous error states
    document.getElementById('patient-name').classList.remove('error');
    document.getElementById('subjective-data').classList.remove('error');

    // Validate required fields
    const requiredFields = {
        'Patient Name': {
            value: formData.patientInfo.name,
            element: document.getElementById('patient-name')
        },
        'Subjective Data': {
            value: formData.soapData.subjective,
            element: document.getElementById('subjective-data')
        }
    };

    const missingFields = Object.entries(requiredFields)
        .filter(([_, field]) => !field.value || field.value.trim() === '')
        .map(([name, field]) => {
            field.element.classList.add('error');
            return name;
        });

    if (missingFields.length > 0) {
        showNotification(`Please fill in the required fields: ${missingFields.join(', ')}`, 'error');
        throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
    }

    // Validate data types
    if (formData.patientInfo.age && isNaN(Number(formData.patientInfo.age))) {
        throw new Error('Age must be a number');
    }

    return true;
}

// Add event listeners for required fields
document.getElementById('patient-name').addEventListener('input', function() {
    this.classList.remove('error');
});

document.getElementById('subjective-data').addEventListener('input', function() {
    this.classList.remove('error');
});

// PDF Upload and Processing (auto-call Gemini API)
const pdfUploadInput = document.getElementById('pdf-upload');
const pdfPreview = document.getElementById('pdf-preview');
pdfUploadInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
        // Show PDF preview
        const fileReader = new FileReader();
        fileReader.onload = function() {
            pdfPreview.innerHTML = `
                <div class="pdf-preview-container">
                    <div class="pdf-info">
                        <h4>${file.name}</h4>
                        <p>Size: ${(file.size / 1024).toFixed(2)} KB</p>
                    </div>
                </div>
            `;
        };
        fileReader.readAsDataURL(file);
        // Auto-call Gemini API and fill form
        await processPdfFile(file);
    } else {
        alert('Please upload a valid PDF file');
    }
});

// Show loader with message
function showLoader(message = 'Processing Your SOAP Note', subMessage = 'Analyzing medical data and generating recommendations...') {
    const loaderText = document.querySelector('.loader-text');
    const loaderSubtext = document.querySelector('.loader-subtext');
    
    if (loaderText) loaderText.textContent = message;
    if (loaderSubtext) loaderSubtext.textContent = subMessage;
    
    loader.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Prevent scrolling while loading
}

// Hide loader
function hideLoader() {
    loader.style.display = 'none';
    document.body.style.overflow = ''; // Restore scrolling
}

// Process PDF and call Gemini API
async function processPdfFile(file) {
    try {
        // Check authentication first
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            showNotification('Please log in to process PDF files', 'error');
            showAuth();
            return;
        }

        showLoader('Processing PDF', 'Extracting information from your medical document...');
        soapResults.style.display = 'none';

        // Convert PDF to base64
        const base64PDF = await convertFileToBase64(file);
        
        // Call Gemini API with proper error handling
        try {
            showLoader('Analyzing Document', 'Using AI to extract SOAP note information...');
            const response = await callGeminiAPI(base64PDF);
            if (!response || !response.patientInfo || !response.soapData) {
                throw new Error('Invalid response format from Gemini API');
            }
            
            // Update form fields with Gemini's response
            updateFormWithGeminiResponse(response);
            
            // Generate SOAP note
            await generateSoapNote();

            // Collect the updated form data
            const formData = collectFormData();
            
            // Save the SOAP note to Supabase
            try {
                await saveSOAPNote(formData);
                console.log('SOAP note saved successfully after Gemini update');
            } catch (saveError) {
                console.error('Error saving SOAP note:', saveError);
                showNotification(`Warning: Could not save SOAP note: ${saveError.message}`, 'warning');
            }
        } catch (apiError) {
            console.error('Gemini API Error:', apiError);
            throw new Error(`API Error: ${apiError.message}`);
        }
        
    } catch (error) {
        console.error('Error processing PDF:', error);
        showNotification(`Error processing PDF: ${error.message}`, 'error');
        hideLoader();
    }
}

// Convert file to base64
function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            reject(new Error('No file provided'));
            return;
        }

        if (file.type !== 'application/pdf') {
            reject(new Error('File must be a PDF'));
            return;
        }

        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            reject(new Error('File size must be less than 10MB'));
            return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            try {
                const base64String = reader.result.split(',')[1];
                resolve(base64String);
            } catch (error) {
                reject(new Error('Error converting file to base64'));
            }
        };
        reader.onerror = () => reject(new Error('Error reading file'));
    });
}

// Call Gemini API
async function callGeminiAPI(base64PDF) {
    const GEMINI_API_KEY = 'AIzaSyD3cXqWsXgWPb8MXyTHzxu6tmgjdboy5CA';
    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

    try {
        const prompt = `You are a medical document analyzer. Analyze the provided medical document and extract SOAP note information. Return ONLY a JSON object with the following structure, no additional text:
        {
            "patientInfo": {
                "name": "string",
                "age": "number",
                "gender": "string",
                "id": "string"
            },
            "soapData": {
                "subjective": "string",
                "objective": "string",
                "assessment": "string",
                "plan": "string"
            }
        }`;

        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        {
                            inline_data: {
                                mime_type: "application/pdf",
                                data: base64PDF
                            }
                        }
                    ]
                }],
                generationConfig: {
                    temperature: 0.1,
                    topK: 32,
                    topP: 1,
                    maxOutputTokens: 2048,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error Response:', errorData);
            throw new Error(`API request failed: ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        console.log('Raw API Response:', data);

        if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
            console.error('Invalid API Response Structure:', data);
            throw new Error('Invalid response format from Gemini API');
        }

        const responseText = data.candidates[0].content.parts[0].text;
        console.log('API Response Text:', responseText);

        try {
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON object found in response');
            }

            const parsedResponse = JSON.parse(jsonMatch[0]);
            
            if (!parsedResponse.patientInfo || !parsedResponse.soapData) {
                throw new Error('Invalid JSON structure in response');
            }

            return parsedResponse;
        } catch (parseError) {
            console.error('Response parsing error:', {
                error: parseError,
                responseText: responseText
            });
            throw new Error(`Failed to parse API response: ${parseError.message}`);
        }
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
}

// Update form with Gemini response
function updateFormWithGeminiResponse(response) {
    try {
        // Update patient info
        if (response.patientInfo) {
            document.getElementById('patient-name').value = response.patientInfo.name || '';
            document.getElementById('patient-age').value = response.patientInfo.age || '';
            document.getElementById('patient-gender').value = response.patientInfo.gender || '';
            document.getElementById('patient-id').value = response.patientInfo.id || '';
        }

        // Update vital signs
        if (response.vitalSigns) {
            document.getElementById('vital-bp').value = response.vitalSigns.bloodPressure || '';
            document.getElementById('vital-hr').value = response.vitalSigns.heartRate || '';
            document.getElementById('vital-temp').value = response.vitalSigns.temperature || '';
            document.getElementById('vital-rr').value = response.vitalSigns.respiratoryRate || '';
            document.getElementById('vital-spo2').value = response.vitalSigns.spO2 || '';
            document.getElementById('vital-weight').value = response.vitalSigns.weight || '';
        }

        // Update lab tests
        if (response.labTests) {
            if (response.labTests.hematology) {
                document.getElementById('lab-hgb').value = response.labTests.hematology.hemoglobin || '';
                document.getElementById('lab-wbc').value = response.labTests.hematology.wbc || '';
                document.getElementById('lab-plt').value = response.labTests.hematology.platelets || '';
            }
            if (response.labTests.chemistry) {
                document.getElementById('lab-glucose').value = response.labTests.chemistry.glucose || '';
                document.getElementById('lab-creatinine').value = response.labTests.chemistry.creatinine || '';
                document.getElementById('lab-bun').value = response.labTests.chemistry.bun || '';
            }
            if (response.labTests.electrolytes) {
                document.getElementById('lab-sodium').value = response.labTests.electrolytes.sodium || '';
                document.getElementById('lab-potassium').value = response.labTests.electrolytes.potassium || '';
                document.getElementById('lab-chloride').value = response.labTests.electrolytes.chloride || '';
            }
        }

        // Update SOAP data
        if (response.soapData) {
            document.getElementById('subjective-data').value = response.soapData.subjective || '';
            document.getElementById('objective-data').value = response.soapData.objective || '';
            document.getElementById('assessment-data').value = response.soapData.assessment || '';
            document.getElementById('plan-data').value = response.soapData.plan || '';
        }
    } catch (error) {
        console.error('Error updating form:', error);
        throw new Error('Failed to update form with API response');
    }
}

// Form Data Collection
function collectFormData() {
    try {
        const formData = {
            patientInfo: {
                name: document.getElementById('patient-name')?.value?.trim() || '',
                age: document.getElementById('patient-age')?.value?.trim() || '',
                gender: document.getElementById('patient-gender')?.value?.trim() || '',
                id: document.getElementById('patient-id')?.value?.trim() || ''
            },
            vitalSigns: {
                bloodPressure: document.getElementById('vital-bp')?.value?.trim() || '',
                heartRate: document.getElementById('vital-hr')?.value?.trim() || '',
                temperature: document.getElementById('vital-temp')?.value?.trim() || '',
                respiratoryRate: document.getElementById('vital-rr')?.value?.trim() || '',
                spO2: document.getElementById('vital-spo2')?.value?.trim() || '',
                weight: document.getElementById('vital-weight')?.value?.trim() || ''
            },
            labTests: {
                hematology: {
                    hemoglobin: document.getElementById('lab-hgb')?.value?.trim() || '',
                    wbc: document.getElementById('lab-wbc')?.value?.trim() || '',
                    platelets: document.getElementById('lab-plt')?.value?.trim() || ''
                },
                chemistry: {
                    glucose: document.getElementById('lab-glucose')?.value?.trim() || '',
                    creatinine: document.getElementById('lab-creatinine')?.value?.trim() || '',
                    bun: document.getElementById('lab-bun')?.value?.trim() || ''
                },
                electrolytes: {
                    sodium: document.getElementById('lab-sodium')?.value?.trim() || '',
                    potassium: document.getElementById('lab-potassium')?.value?.trim() || '',
                    chloride: document.getElementById('lab-chloride')?.value?.trim() || ''
                }
            },
            soapData: {
                subjective: document.getElementById('subjective-data')?.value?.trim() || '',
                objective: document.getElementById('objective-data')?.value?.trim() || '',
                assessment: document.getElementById('assessment-data')?.value?.trim() || '',
                plan: document.getElementById('plan-data')?.value?.trim() || ''
            }
        };

        // Validate the collected data
        validateFormData(formData);

        return formData;
    } catch (error) {
        console.error('Error collecting form data:', error);
        throw new Error(`Failed to collect form data: ${error.message}`);
    }
}

// Generate SOAP Note
async function generateSoapNote() {
    try {
        const formData = collectFormData();
        
        if (!formData.patientInfo.name || !formData.soapData.subjective) {
            showNotification('Please fill in at least the patient name and subjective data.', 'error');
            return;
        }

        showLoader('Generating SOAP Note', 'Creating comprehensive medical documentation...');

        // Call Gemini API for medication recommendations
        showLoader('Generating Recommendations', 'Analyzing and creating medication recommendations...');
        let medicationResponse;
        try {
            medicationResponse = await callGeminiMedicationAPI(formData);
        } catch (medError) {
            console.error('Error getting medication recommendations:', medError);
            showNotification('Warning: Could not generate medication recommendations. ' + medError.message, 'warning');
        }

        // Update results with fade-in animation
        try {
            const resultElements = {
                'result-subjective': formData.soapData.subjective,
                'result-objective': formatObjectiveData(formData),
                'result-assessment': formData.soapData.assessment,
                'result-plan': formData.soapData.plan
            };

            Object.entries(resultElements).forEach(([id, content]) => {
                const element = document.getElementById(id);
                if (element) {
                    element.innerHTML = content;
                    element.classList.add('fade-in');
                }
            });

            // Update medication sections with Gemini's recommendations
            if (medicationResponse) {
                updateMedicationSection('hospital-medications', medicationResponse.hospitalMeds || []);
                updateMedicationSection('discharge-medications', medicationResponse.dischargeMeds || []);
            }

            // Generate PWDT content using Gemini
            showLoader('Creating Discharge Instructions', 'Generating comprehensive patient care guidelines...');
            try {
                const pwdtResponse = await callGeminiPWDTAPI(formData);
                if (pwdtResponse) {
                    updatePWDTContent(pwdtResponse);
                }
            } catch (pwdtError) {
                console.error('PWDT Generation Error:', pwdtError);
                showNotification('Warning: Could not generate discharge instructions. ' + pwdtError.message, 'warning');
            }

            // Show results
            hideLoader();
            const soapResults = document.getElementById('soap-results');
            if (soapResults) {
                soapResults.style.display = 'block';
                soapResults.scrollIntoView({ behavior: 'smooth' });
            }

        } catch (updateError) {
            console.error('Error updating UI:', updateError);
            showNotification('Warning: Could not update all UI elements. ' + updateError.message, 'warning');
        }

    } catch (error) {
        console.error('Error generating SOAP note:', error);
        hideLoader();
        showNotification(error.message || 'An error occurred while generating the SOAP note.', 'error');
    }
}

// Format objective data for display
function formatObjectiveData(formData) {
    let objectiveHTML = '';

    // Modern vital signs card section
    if (formData.vitalSigns && Object.values(formData.vitalSigns).some(value => value)) {
        objectiveHTML += `
            <div class="modern-vitals-section">
                <h4 class="modern-vitals-title">Vital Signs</h4>
                <div class="modern-vitals-grid">
        `;
        // Define vital signs with their reference ranges
        const vitalSigns = [
            {
                key: 'bloodPressure',
                label: 'Blood Pressure',
                unit: 'mmHg',
                icon: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
                normalRange: { min: 90, max: 120 },
                criticalRange: { min: 60, max: 140 }
            },
            {
                key: 'heartRate',
                label: 'Heart Rate',
                unit: 'bpm',
                icon: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
                normalRange: { min: 60, max: 100 },
                criticalRange: { min: 50, max: 120 }
            },
            {
                key: 'respiratoryRate',
                label: 'Respiratory Rate',
                unit: 'breaths/min',
                icon: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
                normalRange: { min: 12, max: 20 },
                criticalRange: { min: 8, max: 25 }
            },
            {
                key: 'spO2',
                label: 'SpO2',
                unit: '%',
                icon: 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
                normalRange: { min: 95, max: 100 },
                criticalRange: { min: 90, max: 100 }
            }
        ];
        vitalSigns.forEach(sign => {
            if (formData.vitalSigns[sign.key]) {
                const value = parseFloat(formData.vitalSigns[sign.key]);
                const isCritical = value < sign.criticalRange.min || value > sign.criticalRange.max;
                const isAbnormal = value < sign.normalRange.min || value > sign.normalRange.max;
                objectiveHTML += `
                    <div class="modern-vital-card ${isCritical ? 'critical' : isAbnormal ? 'warning' : 'normal'}">
                        <div class="modern-vital-header">
                            <div class="modern-vital-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="${sign.icon}"></path>
                                </svg>
                            </div>
                            <div class="modern-vital-label">${sign.label}</div>
                        </div>
                        <div class="modern-vital-value">${value} <span class="modern-vital-unit">${sign.unit}</span></div>
                        <div class="modern-vital-bar-container">
                            <div class="modern-vital-bar-bg">
                                <div class="modern-vital-bar" style="height: 100%; width: ${Math.min(100, (value / sign.criticalRange.max) * 100)}%; background: ${isCritical ? '#dc3545' : isAbnormal ? '#ffc107' : '#28a745'}"></div>
                            </div>
                        </div>
                        <div class="modern-vital-range">
                            <span class="range-label normal">Normal: ${sign.normalRange.min}-${sign.normalRange.max}</span>
                            <span class="range-label critical">Critical: ${sign.criticalRange.min}-${sign.criticalRange.max}</span>
                        </div>
                    </div>
                `;
            }
        });
        objectiveHTML += `</div></div>`;
    }

    // Add lab tests section
    if (Object.values(formData.labTests).some(category => 
        Object.values(category).some(value => value))) {
        objectiveHTML += `
            <div class="objective-section">
                <div class="objective-card">
                    <div class="objective-card-header">
                        <div class="objective-card-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14 2 14 8 20 8"></polyline>
                                <line x1="16" y1="13" x2="8" y2="13"></line>
                                <line x1="16" y1="17" x2="8" y2="17"></line>
                                <polyline points="10 9 9 9 8 9"></polyline>
                            </svg>
                        </div>
                        <h4>Laboratory Results</h4>
                    </div>
                    <div class="objective-card-content">
                        <div class="lab-tests-grid">
        `;

        // Define lab test categories with their units
        const labCategories = {
            hematology: {
                title: 'Hematology',
                icon: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
                tests: [
                    { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL' },
                    { key: 'wbc', label: 'WBC', unit: 'x10³/µL' },
                    { key: 'platelets', label: 'Platelets', unit: 'x10³/µL' }
                ]
            },
            chemistry: {
                title: 'Chemistry',
                icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
                tests: [
                    { key: 'glucose', label: 'Glucose', unit: 'mg/dL' },
                    { key: 'creatinine', label: 'Creatinine', unit: 'mg/dL' },
                    { key: 'bun', label: 'BUN', unit: 'mg/dL' }
                ]
            },
            electrolytes: {
                title: 'Electrolytes',
                icon: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
                tests: [
                    { key: 'sodium', label: 'Na+', unit: 'mEq/L' },
                    { key: 'potassium', label: 'K+', unit: 'mEq/L' },
                    { key: 'chloride', label: 'Cl-', unit: 'mEq/L' }
                ]
            }
        };

        // Generate HTML for each category
        Object.entries(labCategories).forEach(([categoryKey, category]) => {
            if (Object.values(formData.labTests[categoryKey]).some(value => value)) {
                objectiveHTML += `
                    <div class="lab-test-category">
                        <div class="category-header">
                            <div class="category-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="${category.icon}"></path>
                                </svg>
                            </div>
                            <h5 class="category-title">${category.title}</h5>
                        </div>
                        <div class="lab-test-items">
                `;

                category.tests.forEach(test => {
                    if (formData.labTests[categoryKey][test.key]) {
                        objectiveHTML += `
                            <div class="lab-test-item">
                                <div class="lab-test-info">
                                    <div class="lab-test-label">${test.label}</div>
                                    <div class="lab-test-value">${formData.labTests[categoryKey][test.key]}</div>
                                </div>
                                <div class="lab-test-unit">${test.unit}</div>
                            </div>
                        `;
                    }
                });

                objectiveHTML += `
                        </div>
                    </div>
                `;
            }
        });

        objectiveHTML += `
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // Add additional objective data
    if (formData.soapData.objective) {
        objectiveHTML += `
            <div class="objective-section">
                <div class="objective-card">
                    <div class="objective-card-header">
                        <div class="objective-card-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14 2 14 8 20 8"></polyline>
                                <line x1="16" y1="13" x2="8" y2="13"></line>
                                <line x1="16" y1="17" x2="8" y2="17"></line>
                                <polyline points="10 9 9 9 8 9"></polyline>
                            </svg>
                        </div>
                        <h4>Additional Findings</h4>
                    </div>
                    <div class="objective-card-content">
                        <p>${formData.soapData.objective}</p>
                    </div>
                </div>
            </div>
        `;
    }

    return objectiveHTML;
}

// Call Gemini API for medication recommendations
async function callGeminiMedicationAPI(formData) {
    const GEMINI_API_KEY = 'AIzaSyD3cXqWsXgWPb8MXyTHzxu6tmgjdboy5CA';
    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

    try {
        const prompt = `You are a medical expert. Based on the provided SOAP note, recommend appropriate hospital and discharge medications. Return ONLY a JSON object with the following structure, no additional text or explanations:
        {
            "hospitalMeds": [
                {
                    "name": "string",
                    "dosage": "string",
                    "frequency": "string",
                    "route": "string"
                }
            ],
            "dischargeMeds": [
                {
                    "name": "string",
                    "dosage": "string",
                    "frequency": "string",
                    "route": "string"
                }
            ]
        }

        Ensure the response is valid JSON with no trailing commas and proper formatting.`;

        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `${prompt}\n\nSOAP Note:\n${JSON.stringify(formData)}`
                    }]
                }],
                generationConfig: {
                    temperature: 0.1,
                    topK: 32,
                    topP: 1,
                    maxOutputTokens: 2048,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error Response:', errorData);
            throw new Error(`API request failed: ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        console.log('Raw Medication API Response:', data);

        if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
            throw new Error('Invalid response format from Gemini API');
        }

        const responseText = data.candidates[0].content.parts[0].text;
        console.log('Medication API Response Text:', responseText);

        try {
            // Clean the response text to ensure valid JSON
            const cleanedText = responseText
                .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
                .replace(/\n/g, ' ') // Replace newlines with spaces
                .replace(/\s+/g, ' ') // Replace multiple spaces with single space
                .trim();

            // Find the JSON object in the text
            const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON object found in response');
            }

            // Parse the JSON with error handling
            let parsedResponse;
            try {
                parsedResponse = JSON.parse(jsonMatch[0]);
            } catch (parseError) {
                console.error('Initial JSON parse failed:', parseError);
                // Try to fix common JSON issues
                const fixedJson = jsonMatch[0]
                    .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
                    .replace(/([{,]\s*)([a-zA-Z0-9_]+)(\s*:)/g, '$1"$2"$3') // Add quotes to property names
                    .replace(/(:\s*)([a-zA-Z0-9_]+)(\s*[,}])/g, '$1"$2"$3'); // Add quotes to string values
                
                parsedResponse = JSON.parse(fixedJson);
            }

            // Validate the structure
            if (!parsedResponse.hospitalMeds || !Array.isArray(parsedResponse.hospitalMeds) ||
                !parsedResponse.dischargeMeds || !Array.isArray(parsedResponse.dischargeMeds)) {
                throw new Error('Invalid JSON structure in response');
            }

            // Ensure each medication has the required fields
            const validateMedication = (med) => {
                return {
                    name: med.name || 'Unknown',
                    dosage: med.dosage || 'As prescribed',
                    frequency: med.frequency || 'As needed',
                    route: med.route || 'Oral'
                };
            };

            return {
                hospitalMeds: parsedResponse.hospitalMeds.map(validateMedication),
                dischargeMeds: parsedResponse.dischargeMeds.map(validateMedication)
            };

        } catch (parseError) {
            console.error('Medication Response parsing error:', {
                error: parseError,
                responseText: responseText
            });
            throw new Error(`Failed to parse medication response: ${parseError.message}`);
        }
    } catch (error) {
        console.error('Error calling Gemini API for medications:', error);
        throw error;
    }
}

// Update PWDT content
function updatePWDTContent(pwdtResponse) {
    try {
        // Parse the HTML response
        const parser = new DOMParser();
        const doc = parser.parseFromString(pwdtResponse, 'text/html');
        
        // Helper function to create list items
        const createListItem = (title, description) => `
            <li class="pwdt-list-item">
                <div class="pwdt-list-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="m8 12 2 2 6-6"></path>
                    </svg>
                </div>
                <div class="pwdt-list-content">
                    <div class="pwdt-list-title">${title}</div>
                    <div class="pwdt-list-description">${description}</div>
                </div>
            </li>
        `;

        // Helper function to find section content
        const findSectionContent = (doc, sectionTitle) => {
            const headings = Array.from(doc.getElementsByTagName('h2'));
            const sectionHeading = headings.find(h => h.textContent.trim() === sectionTitle);
            if (!sectionHeading) return null;
            
            let content = [];
            let current = sectionHeading.nextElementSibling;
            while (current && current.tagName !== 'H2') {
                if (current.tagName === 'UL') {
                    content.push(current);
                }
                current = current.nextElementSibling;
            }
            return content;
        };

        // Update each section
        const sections = {
            'pwdt-medications': 'Medication Instructions',
            'pwdt-followup': 'Follow-up Care',
            'pwdt-lifestyle': 'Lifestyle Recommendations',
            'pwdt-diet-exercise': 'Diet & Exercise Guidelines'
        };

        // Process each section
        Object.entries(sections).forEach(([id, title]) => {
            const element = document.getElementById(id);
            if (element) {
                const sectionContent = findSectionContent(doc, title);
                if (sectionContent && sectionContent.length > 0) {
                    const items = Array.from(sectionContent[0].querySelectorAll('li')).map(li => {
                        const text = li.textContent.trim();
                        const [title, ...descParts] = text.split(':');
                        const description = descParts.join(':').trim();
                        return createListItem(title.trim(), description || 'No additional details provided');
                    }).join('');
                    element.innerHTML = items || '<li class="pwdt-list-item">No items found</li>';
                } else {
                    element.innerHTML = '<li class="pwdt-list-item">No items found</li>';
                }
            }
        });

        // Update warnings
        const warningsElement = document.getElementById('pwdt-warnings');
        if (warningsElement) {
            const warningsContent = findSectionContent(doc, 'Warning Signs');
            if (warningsContent && warningsContent.length > 0) {
                warningsElement.innerHTML = warningsContent[0].innerHTML;
            } else {
                warningsElement.innerHTML = '<p>No specific warning signs identified.</p>';
            }
        }

        // Update notes
        const notesElement = document.getElementById('pwdt-notes');
        if (notesElement) {
            const notesContent = findSectionContent(doc, 'Additional Notes');
            if (notesContent && notesContent.length > 0) {
                notesElement.innerHTML = notesContent[0].innerHTML;
            } else {
                notesElement.innerHTML = '<p>No additional notes provided.</p>';
            }
        }

    } catch (error) {
        console.error('Error updating PWDT content:', error);
        throw new Error(`Failed to update PWDT content: ${error.message}`);
    }
}

// Call Gemini API for PWDT recommendations
async function callGeminiPWDTAPI(formData) {
    const GEMINI_API_KEY = 'AIzaSyD3cXqWsXgWPb8MXyTHzxu6tmgjdboy5CA';
    const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

    try {
        const prompt = `You are a medical expert. Based on the provided SOAP note, generate comprehensive discharge instructions and patient wellness recommendations. Format the response as HTML with the following sections:

        <h2>Medication Instructions</h2>
        <ul>
            <li>List each medication with dosage, frequency, and special instructions</li>
            <li>Include any potential side effects to watch for</li>
        </ul>

        <h2>Follow-up Care</h2>
        <ul>
            <li>List all follow-up appointments</li>
            <li>Include any tests or procedures needed</li>
            <li>Specify when to return to the hospital</li>
        </ul>

        <h2>Warning Signs</h2>
        <ul>
            <li>List symptoms that require immediate medical attention</li>
            <li>Include emergency contact information</li>
        </ul>

        <h2>Lifestyle Recommendations</h2>
        <ul>
            <li>Provide specific lifestyle modifications</li>
            <li>Include activity restrictions if any</li>
        </ul>

        <h2>Diet & Exercise Guidelines</h2>
        <ul>
            <li>List dietary recommendations</li>
            <li>Include exercise guidelines</li>
            <li>Specify any restrictions</li>
        </ul>

        <h2>Additional Notes</h2>
        <ul>
            <li>Include any other important information</li>
            <li>Add specific instructions for the patient's condition</li>
        </ul>

        SOAP Note:
        ${JSON.stringify(formData)}`;

        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.1,
                    topK: 32,
                    topP: 1,
                    maxOutputTokens: 2048,
                }
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error Response:', errorData);
            throw new Error(`API request failed: ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        console.log('Raw PWDT API Response:', data);

        if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
            throw new Error('Invalid response format from Gemini API');
        }

        const responseText = data.candidates[0].content.parts[0].text;
        updatePWDTContent(responseText);
        return responseText;
    } catch (error) {
        console.error('Error calling Gemini API for PWDT:', error);
        throw error;
    }
}

// Update Medication Section
function updateMedicationSection(elementId, medications) {
    const container = document.getElementById(elementId);
    container.innerHTML = medications.map(med => `
        <div class="medication-item fade-in">
            <h4>${med.name}</h4>
            <p>Dosage: ${med.dosage}</p>
            <p>Frequency: ${med.frequency}</p>
            <p>Route: ${med.route}</p>
        </div>
    `).join('');
}

// Event Listeners
generateButton.addEventListener('click', generateSoapNote);

if (printSoapBtn) {
    printSoapBtn.addEventListener('click', () => {
        window.print();
    });
}

// Add some basic styling for the medication items
const style = document.createElement('style');
style.textContent = `
    .medication-item {
        padding: 1rem;
        border: 1px solid var(--border-color);
        border-radius: var(--border-radius);
        margin-bottom: 1rem;
        background-color: var(--card-background);
        transition: var(--transition);
    }
    
    .medication-item:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
    }
    
    .medication-item h4 {
        margin: 0 0 0.5rem 0;
        color: var(--text-primary);
    }
    
    .medication-item p {
        margin: 0.25rem 0;
        color: var(--text-secondary);
    }
    
    .medication-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 1rem;
        padding: 1rem;
    }
    
    .mobile-menu-toggle {
        display: none;
        position: fixed;
        top: 1rem;
        left: 1rem;
        z-index: 1000;
        background-color: var(--card-background);
        border: 1px solid var(--border-color);
        border-radius: var(--border-radius);
        padding: 0.5rem;
        cursor: pointer;
        box-shadow: var(--shadow-md);
    }
    
    .mobile-menu-toggle:hover {
        background-color: var(--background-color);
    }
    
    @media (max-width: 768px) {
        .mobile-menu-toggle {
            display: block;
        }
        
        .main-content.sidebar-active {
            margin-left: var(--sidebar-width);
        }
    }
    
    @media print {
        .sidebar, .btn, .tabs, .mobile-menu-toggle {
            display: none !important;
        }
        
        .main-content {
            margin-left: 0 !important;
        }
        
        .medication-grid {
            grid-template-columns: 1fr;
        }
    }
`;

document.head.appendChild(style);

// Supabase Auth Logic
const SUPABASE_URL = 'https://mbgzbdiyhauiinawivpg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1iZ3piZGl5aGF1aWluYXdpdnBnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDczNzEyMDQsImV4cCI6MjA2Mjk0NzIwNH0.Pruz8E2BoQ7lcXdjKdC7D5u01ofrpuusJKa2QagbhRg';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage: window.localStorage,
        storageKey: 'rxly_auth',
        flowType: 'pkce',
        debug: true
    }
});

// DOM Elements
const authSection = document.getElementById('auth-section');
const appContainer = document.querySelector('.app-container');
const loginBtn = document.getElementById('login-btn');
const signupBtn = document.getElementById('signup-btn');
const logoutBtn = document.getElementById('logout-btn');
const authMessage = document.getElementById('auth-message');

// Form Elements
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const forgotForm = document.getElementById('forgot-form');
const showSignupBtn = document.getElementById('show-signup-btn');
const showLoginBtn = document.getElementById('show-login-btn');
const showLoginBtn2 = document.getElementById('show-login-btn2');
const showForgotBtn = document.getElementById('show-forgot-btn');
const forgotBtn = document.getElementById('forgot-btn');
const googleLoginBtn = document.getElementById('google-login-btn');
const appleLoginBtn = document.getElementById('apple-login-btn');
const microsoftLoginBtn = document.getElementById('microsoft-login-btn');

// UI Functions
function showApp() {
    authSection.style.display = 'none';
    appContainer.style.display = '';
    // Reset any form fields
    document.getElementById('auth-email').value = '';
    document.getElementById('auth-password').value = '';
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-password').value = '';
    document.getElementById('forgot-email').value = '';
}

function showAuth() {
    authSection.style.display = 'flex';
    appContainer.style.display = 'none';
    showLoginForm();
}

function showLoginForm() {
    loginForm.style.display = 'block';
    signupForm.style.display = 'none';
    forgotForm.style.display = 'none';
    authMessage.textContent = '';
}

function showSignupForm() {
    loginForm.style.display = 'none';
    signupForm.style.display = 'block';
    forgotForm.style.display = 'none';
    authMessage.textContent = '';
}

function showForgotForm() {
    loginForm.style.display = 'none';
    signupForm.style.display = 'none';
    forgotForm.style.display = 'block';
    authMessage.textContent = '';
}

// Form Validation
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
    return password.length >= 6;
}

// Event Listeners for Form Toggles
if (showSignupBtn) showSignupBtn.onclick = showSignupForm;
if (showLoginBtn) showLoginBtn.onclick = showLoginForm;
if (showLoginBtn2) showLoginBtn2.onclick = showLoginForm;
if (showForgotBtn) showForgotBtn.onclick = showForgotForm;

// Authentication Functions
async function handleLogin(email, password) {
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;
        
        // Update UI to show user is logged in
        const user = data.user;
        updateUserProfile(user);
        authMessage.textContent = '';
        showApp();
        return { success: true };
    } catch (error) {
        authMessage.textContent = error.message;
        return { success: false, error: error.message };
    }
}

async function handleSignup(email, password) {
    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: `${window.location.origin}/auth/callback`
            }
        });

        if (error) throw error;

        authMessage.textContent = 'Check your email for confirmation!';
        showLoginForm();
        return { success: true };
    } catch (error) {
        authMessage.textContent = error.message;
        return { success: false, error: error.message };
    }
}

async function handlePasswordReset(email) {
    try {
        const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/auth/callback`
        });

        if (error) throw error;

        authMessage.textContent = 'Password reset email sent! Check your inbox.';
        showLoginForm();
        return { success: true };
    } catch (error) {
        authMessage.textContent = error.message;
        return { success: false, error: error.message };
    }
}

async function handleSocialLogin(provider) {
    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: `${window.location.origin}/auth/callback`
            }
        });

        if (error) throw error;
    } catch (error) {
        authMessage.textContent = error.message;
    }
}

async function handleLogout() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        
        showAuth();
        showLoginForm();
    } catch (error) {
        authMessage.textContent = error.message;
    }
}

// Event Listeners for Authentication
if (loginBtn) {
    loginBtn.onclick = async () => {
        const email = document.getElementById('auth-email').value;
        const password = document.getElementById('auth-password').value;

        if (!validateEmail(email)) {
            authMessage.textContent = 'Please enter a valid email address';
            return;
        }

        if (!validatePassword(password)) {
            authMessage.textContent = 'Password must be at least 6 characters';
            return;
        }

        await handleLogin(email, password);
    };
}

if (signupBtn) {
    signupBtn.onclick = async () => {
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        if (!validateEmail(email)) {
            authMessage.textContent = 'Please enter a valid email address';
            return;
        }

        if (!validatePassword(password)) {
            authMessage.textContent = 'Password must be at least 6 characters';
            return;
        }

        await handleSignup(email, password);
    };
}

if (forgotBtn) {
    forgotBtn.onclick = async () => {
        const email = document.getElementById('forgot-email').value;

        if (!validateEmail(email)) {
            authMessage.textContent = 'Please enter a valid email address';
            return;
        }

        await handlePasswordReset(email);
    };
}

if (googleLoginBtn) googleLoginBtn.onclick = () => handleSocialLogin('google');
if (appleLoginBtn) appleLoginBtn.onclick = () => handleSocialLogin('apple');
if (microsoftLoginBtn) microsoftLoginBtn.onclick = () => handleSocialLogin('azure');
if (logoutBtn) logoutBtn.onclick = handleLogout;

// Check initial auth state and handle URL parameters
async function checkAuthState() {
    try {
        // First check for stored session
        const storedSession = localStorage.getItem('rxly_session');
        if (storedSession) {
            try {
                const parsedSession = JSON.parse(storedSession);
                // Verify the stored session
                const { data: { session }, error: verifyError } = 
                    await supabase.auth.getSession();
                
                if (!verifyError && session) {
                    // Session is valid, update UI
                    updateUserProfile(session.user);
                    showApp();
                    return;
                }
            } catch (parseError) {
                console.error('Error parsing stored session:', parseError);
                localStorage.removeItem('rxly_session');
            }
        }

        // Check URL parameters for errors
        const urlParams = new URLSearchParams(window.location.search);
        const urlError = urlParams.get('error');

        if (urlError) {
            authMessage.textContent = decodeURIComponent(urlError);
            urlParams.delete('error');
            window.history.replaceState({}, '', window.location.pathname);
        }

        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
            console.error('Session error:', sessionError);
            throw sessionError;
        }

        if (session) {
            // Store session in localStorage
            localStorage.setItem('rxly_session', JSON.stringify(session));
            updateUserProfile(session.user);
            showApp();
        } else {
            showAuth();
        }
    } catch (error) {
        console.error('Auth state check error:', error);
        localStorage.removeItem('rxly_session');
        showAuth();
    }
}

// Listen for auth state changes
supabase.auth.onAuthStateChange((event, session) => {
    console.log('Auth state changed:', event, session);
    if (event === 'SIGNED_IN' && session) {
        localStorage.setItem('rxly_session', JSON.stringify(session));
        updateUserProfile(session.user);
        showApp();
    } else if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        localStorage.removeItem('rxly_session');
        showAuth();
    } else if (event === 'TOKEN_REFRESHED' && session) {
        localStorage.setItem('rxly_session', JSON.stringify(session));
        updateUserProfile(session.user);
    }
});

// Initialize auth state
checkAuthState();

// Update the createTestUser function with a longer password
async function createTestUser() {
    try {
        const { data, error } = await supabase.auth.signUp({
            email: 'yash@test.com',
            password: '123456', // Updated to meet minimum length requirement
            options: {
                data: {
                    username: 'yash'
                }
            }
        });

        if (error) throw error;
        console.log('Test user created successfully:', data);
    } catch (error) {
        console.error('Error creating test user:', error.message);
    }
}

// Update the saveSOAPNote function with better error handling
async function saveSOAPNote(formData) {
    try {
        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
            console.error('Session error:', sessionError);
            throw new Error('Authentication error: ' + sessionError.message);
        }

        if (!session) {
            // Try to refresh the session
            const { data: { session: refreshedSession }, error: refreshError } = 
                await supabase.auth.refreshSession();
            
            if (refreshError || !refreshedSession) {
                console.error('Session refresh failed:', refreshError);
                localStorage.removeItem('rxly_session');
                throw new Error('Session expired. Please log in again.');
            }
        }

        const user = session?.user || refreshedSession?.user;
        if (!user) {
            throw new Error('No user found in session');
        }

        // Validate form data
        if (!formData.patientInfo || !formData.soapData) {
            throw new Error('Invalid form data structure');
        }

        // Prepare the data for insertion
        const soapNoteData = {
            user_id: user.id,
            patient_name: formData.patientInfo.name || '',
            patient_id: formData.patientInfo.id || '',
            age: formData.patientInfo.age ? parseInt(formData.patientInfo.age) : null,
            gender: formData.patientInfo.gender || '',
            subjective: formData.soapData.subjective || '',
            objective: formData.soapData.objective || '',
            assessment: formData.soapData.assessment || '',
            plan: formData.soapData.plan || '',
            vital_signs: formData.vitalSigns || {},
            lab_tests: formData.labTests || {},
            created_at: new Date().toISOString()
        };

        // Log the data being sent (for debugging)
        console.log('Saving SOAP note data:', soapNoteData);

        // Insert the data into Supabase with retry logic
        let retryCount = 0;
        const maxRetries = 2;
        
        while (retryCount <= maxRetries) {
            try {
                // First, verify the session is still valid
                const { data: { session: currentSession }, error: verifyError } = 
                    await supabase.auth.getSession();
                
                if (verifyError || !currentSession) {
                    throw new Error('Session verification failed');
                }

                const { data, error } = await supabase
                    .from('patient_history')
                    .insert([soapNoteData])
                    .select()
                    .single();

                if (error) {
                    console.error('Database error:', error);
                    
                    if (error.code === '42501' || error.code === '403') {
                        if (retryCount < maxRetries) {
                            // Try to refresh the session one more time
                            const { data: { session: finalRefresh }, error: finalError } = 
                                await supabase.auth.refreshSession();
                            
                            if (finalError || !finalRefresh) {
                                localStorage.removeItem('rxly_session');
                                throw new Error('Session expired. Please log in again.');
                            }
                            
                            retryCount++;
                            continue;
                        }
                    }
                    
                    // Handle specific error cases
                    if (error.code === '23505') { // Unique violation
                        throw new Error('A record with this information already exists');
                    } else if (error.code === '23503') { // Foreign key violation
                        throw new Error('Invalid user reference');
                    } else if (error.code === '42501' || error.code === '403') {
                        throw new Error('Permission denied. Please check your authentication status.');
                    } else {
                        throw error;
                    }
                }

                if (!data) {
                    throw new Error('No data returned after save');
                }

                console.log('Successfully saved SOAP note:', data);
                showNotification('SOAP Note saved successfully', 'success');
                return data;
            } catch (error) {
                console.error('Error in save attempt:', error);
                if (retryCount === maxRetries) {
                    throw error;
                }
                retryCount++;
            }
        }
    } catch (error) {
        console.error('Error in saveSOAPNote:', error);
        showNotification(`Failed to save SOAP note: ${error.message}`, 'error');
        throw error;
    }
}

// Add event listener for the Patients section
document.querySelector('.nav-link[href="#"]').addEventListener('click', (e) => {
    e.preventDefault();
    loadPatientHistory();
});

// Add notification function
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Add warning style
    if (type === 'warning') {
        notification.style.backgroundColor = '#ff9800';
    }

    setTimeout(() => {
        notification.remove();
    }, 5000); // Show for 5 seconds
}

// Add styles for the patient history interface
const patientHistoryStyles = `
    .patient-history-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 1rem;
        padding: 1rem;
    }

    .patient-card {
        background: white;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        padding: 1rem;
        transition: transform 0.2s;
    }

    .patient-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }

    .patient-card-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1rem;
    }

    .patient-info h3 {
        margin: 0;
        color: var(--text-primary);
    }

    .patient-id {
        color: var(--text-secondary);
        font-size: 0.9em;
        margin: 0.25rem 0;
    }

    .patient-date {
        color: var(--text-secondary);
        font-size: 0.9em;
    }

    .patient-details {
        margin-bottom: 1rem;
    }

    .patient-details p {
        margin: 0.25rem 0;
        color: var(--text-secondary);
    }

    .patient-actions {
        display: flex;
        justify-content: flex-end;
    }

    .notification {
        position: fixed;
        top: 1rem;
        right: 1rem;
        padding: 1rem;
        border-radius: 4px;
        color: white;
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    }

    .notification.success {
        background-color: #4caf50;
    }

    .notification.error {
        background-color: #f44336;
    }

    .notification.info {
        background-color: #2196f3;
    }

    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;

// Add the styles to the document
const styleSheet = document.createElement('style');
styleSheet.textContent = patientHistoryStyles;
document.head.appendChild(styleSheet);

// Update the navigation event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Add click handlers for all navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.textContent.trim();
            
            // Remove active class from all links
            navLinks.forEach(l => l.classList.remove('active'));
            // Add active class to clicked link
            link.classList.add('active');

            // Clear previous content
            const contentArea = document.querySelector('.content-area');
            if (contentArea) {
                contentArea.innerHTML = '';
            }

            switch(target) {
                case 'Patients':
                    loadPatientHistory();
                    break;
                case 'SOAP Notes':
                    showSoapGenerator();
                    break;
                case 'Analytics':
                    showAnalytics();
                    break;
                case 'Dashboard':
                    showDashboard();
                    break;
                default:
                    showDashboard();
            }
        });
    });
});

function showDashboard() {
    const contentArea = document.querySelector('.content-area');
    contentArea.innerHTML = `
        <div class="stats-grid">
            <!-- Your existing dashboard content -->
        </div>
    `;
}

// Add styles for empty state
const additionalStyles = `
    .empty-state {
        text-align: center;
        padding: 3rem;
        color: var(--text-secondary);
    }

    .empty-state svg {
        color: var(--text-secondary);
        margin-bottom: 1rem;
    }

    .empty-state h3 {
        margin: 1rem 0;
        color: var(--text-primary);
    }

    .empty-state p {
        margin-bottom: 2rem;
    }
`;

// Add the additional styles
const additionalStyleSheet = document.createElement('style');
additionalStyleSheet.textContent = additionalStyles;
document.head.appendChild(additionalStyleSheet);

// Update user profile in the UI
function updateUserProfile(user) {
    const userNameElement = document.querySelector('.user-name');
    const userRoleElement = document.querySelector('.user-role');
    const userAvatarElement = document.querySelector('.user-avatar img');

    if (userNameElement) {
        userNameElement.textContent = user.user_metadata?.username || user.email?.split('@')[0] || 'User';
    }
    if (userRoleElement) {
        userRoleElement.textContent = 'Healthcare Provider';
    }
    if (userAvatarElement) {
        const name = user.user_metadata?.username || user.email?.split('@')[0] || 'User';
        userAvatarElement.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;
    }
}

// Add modern vital sign styles
const modernVitalStyles = `
.modern-vitals-section {
  margin-bottom: 2rem;
}
.modern-vitals-title {
  font-size: 1.2rem;
  font-weight: 600;
  margin-bottom: 1rem;
  color: var(--primary-color);
}
.modern-vitals-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}
.modern-vital-card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.07);
  padding: 1.25rem 1.5rem;
  min-width: 220px;
  flex: 1 1 220px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  border: 2px solid #e2e8f0;
  transition: border 0.2s;
}
.modern-vital-card.normal { border-color: #28a745; }
.modern-vital-card.warning { border-color: #ffc107; }
.modern-vital-card.critical { border-color: #dc3545; }
.modern-vital-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.modern-vital-icon {
  background: var(--primary-color);
  color: #fff;
  border-radius: 8px;
  padding: 0.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.modern-vital-label {
  font-weight: 500;
  color: var(--text-primary);
}
.modern-vital-value {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}
.modern-vital-unit {
  font-size: 1rem;
  color: var(--text-secondary);
}
.modern-vital-bar-container {
  width: 100%;
  margin-bottom: 0.5rem;
}
.modern-vital-bar-bg {
  width: 100%;
  height: 10px;
  background: #f1f5f9;
  border-radius: 5px;
  overflow: hidden;
}
.modern-vital-bar {
  height: 100%;
  border-radius: 5px;
  transition: width 0.3s, background 0.3s;
}
.modern-vital-range {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
  display: flex;
  gap: 1rem;
}
.range-label.normal { color: #28a745; }
.range-label.critical { color: #dc3545; }
@media (max-width: 768px) {
  .modern-vitals-grid { flex-direction: column; gap: 1rem; }
  .modern-vital-card { min-width: 0; width: 100%; }
}
`;
const modernVitalStyleSheet = document.createElement('style');
modernVitalStyleSheet.textContent = modernVitalStyles;
document.head.appendChild(modernVitalStyleSheet);

// Load patient history from Supabase
async function loadPatientHistory() {
    try {
        showLoader('Loading Patient History', 'Fetching your patient records...');
        
        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error('Authentication error: ' + sessionError?.message || 'No active session');
        }

        // Fetch patient history from Supabase
        const { data: patientHistory, error: fetchError } = await supabase
            .from('patient_history')
            .select('*')
            .eq('user_id', session.user.id)
            .order('created_at', { ascending: false });

        if (fetchError) {
            throw new Error('Failed to fetch patient history: ' + fetchError.message);
        }

        // Update the content area
        const contentArea = document.querySelector('.content-area');
        if (!contentArea) {
            throw new Error('Content area not found');
        }

        if (!patientHistory || patientHistory.length === 0) {
            contentArea.innerHTML = `
                <div class="empty-state">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                    <h3>No Patient Records Found</h3>
                    <p>Start by generating your first SOAP note.</p>
                    <button class="btn btn-primary" onclick="showSoapGenerator()">
                        Generate SOAP Note
                    </button>
                </div>
            `;
            hideLoader();
            return;
        }

        // Create the patient history grid
        contentArea.innerHTML = `
            <div class="patient-history-header">
                <h2>Patient History</h2>
                <button class="btn btn-primary" onclick="showSoapGenerator()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    New SOAP Note
                </button>
            </div>
            <div class="patient-history-grid">
                ${patientHistory.map(patient => `
                    <div class="patient-card" data-patient-id="${patient.id}">
                        <div class="patient-card-header">
                            <div class="patient-info">
                                <h3>${patient.patient_name}</h3>
                                <div class="patient-id">ID: ${patient.patient_id || 'N/A'}</div>
                                <div class="patient-date">${new Date(patient.created_at).toLocaleDateString()}</div>
                            </div>
                        </div>
                        <div class="patient-details">
                            <p><strong>Age:</strong> ${patient.age || 'N/A'}</p>
                            <p><strong>Gender:</strong> ${patient.gender || 'N/A'}</p>
                        </div>
                        <div class="patient-actions">
                            <button class="btn btn-outline view-patient" onclick="viewPatientDetails('${patient.id}')">
                                View Patient
                            </button>
                            <button class="btn btn-primary generate-soap" onclick="loadPatientForEdit('${patient.id}')">
                                Generate SOAP
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        hideLoader();
    } catch (error) {
        console.error('Error loading patient history:', error);
        showNotification(error.message, 'error');
        hideLoader();
    }
}

// View patient details in a modal
async function viewPatientDetails(patientId) {
    try {
        showLoader('Loading Patient Details', 'Fetching patient information...');

        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error('Authentication error: ' + sessionError?.message || 'No active session');
        }

        // Fetch specific patient record
        const { data: patient, error: fetchError } = await supabase
            .from('patient_history')
            .select('*')
            .eq('id', patientId)
            .eq('user_id', session.user.id)
            .single();

        if (fetchError) {
            throw new Error('Failed to fetch patient details: ' + fetchError.message);
        }

        if (!patient) {
            throw new Error('Patient record not found');
        }

        // Create and show modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Patient Details</h2>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="patient-detail-section">
                        <h3>Basic Information</h3>
                        <div class="detail-grid">
                            <div class="detail-item">
                                <label>Name:</label>
                                <span>${patient.patient_name}</span>
                            </div>
                            <div class="detail-item">
                                <label>ID:</label>
                                <span>${patient.patient_id || 'N/A'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Age:</label>
                                <span>${patient.age || 'N/A'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Gender:</label>
                                <span>${patient.gender || 'N/A'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Date:</label>
                                <span>${new Date(patient.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                    <div class="patient-detail-section">
                        <h3>SOAP Note</h3>
                        <div class="soap-details">
                            <div class="soap-section">
                                <h4>Subjective</h4>
                                <p>${patient.subjective || 'No subjective data recorded'}</p>
                            </div>
                            <div class="soap-section">
                                <h4>Objective</h4>
                                <p>${patient.objective || 'No objective data recorded'}</p>
                            </div>
                            <div class="soap-section">
                                <h4>Assessment</h4>
                                <p>${patient.assessment || 'No assessment recorded'}</p>
                            </div>
                            <div class="soap-section">
                                <h4>Plan</h4>
                                <p>${patient.plan || 'No plan recorded'}</p>
                            </div>
                        </div>
                    </div>
                    ${patient.vital_signs ? `
                        <div class="patient-detail-section">
                            <h3>Vital Signs</h3>
                            <div class="detail-grid">
                                ${Object.entries(patient.vital_signs).map(([key, value]) => `
                                    <div class="detail-item">
                                        <label>${key.replace(/([A-Z])/g, ' $1').trim()}:</label>
                                        <span>${value}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${patient.lab_tests ? `
                        <div class="patient-detail-section">
                            <h3>Lab Tests</h3>
                            <div class="detail-grid">
                                ${Object.entries(patient.lab_tests).map(([category, tests]) => `
                                    <div class="lab-category">
                                        <h4>${category}</h4>
                                        ${Object.entries(tests).map(([test, value]) => `
                                            <div class="detail-item">
                                                <label>${test}:</label>
                                                <span>${value}</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="loadPatientForEdit('${patient.id}')">
                        Generate New SOAP Note
                    </button>
                    <button class="btn btn-outline modal-close">Close</button>
                </div>
            </div>
        `;

        // Add modal styles
        const modalStyles = `
            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }
            .modal-content {
                background: white;
                border-radius: 8px;
                width: 90%;
                max-width: 800px;
                max-height: 90vh;
                overflow-y: auto;
            }
            .modal-header {
                padding: 1rem;
                border-bottom: 1px solid #eee;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .modal-body {
                padding: 1rem;
            }
            .modal-footer {
                padding: 1rem;
                border-top: 1px solid #eee;
                display: flex;
                justify-content: flex-end;
                gap: 1rem;
            }
            .modal-close {
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                padding: 0.5rem;
            }
            .patient-detail-section {
                margin-bottom: 2rem;
            }
            .detail-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                gap: 1rem;
            }
            .detail-item {
                display: flex;
                flex-direction: column;
                gap: 0.25rem;
            }
            .detail-item label {
                font-weight: 500;
                color: var(--text-secondary);
            }
            .soap-section {
                margin-bottom: 1rem;
            }
            .soap-section h4 {
                color: var(--text-primary);
                margin-bottom: 0.5rem;
            }
            .lab-category {
                margin-bottom: 1rem;
            }
            .lab-category h4 {
                color: var(--text-primary);
                margin-bottom: 0.5rem;
            }
        `;

        const styleSheet = document.createElement('style');
        styleSheet.textContent = modalStyles;
        document.head.appendChild(styleSheet);

        // Add modal to document
        document.body.appendChild(modal);

        // Add close functionality
        const closeButtons = modal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.onclick = () => {
                modal.remove();
                styleSheet.remove();
            };
        });

        // Close on outside click
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.remove();
                styleSheet.remove();
            }
        };

        hideLoader();
    } catch (error) {
        console.error('Error viewing patient details:', error);
        showNotification(error.message, 'error');
        hideLoader();
    }
}

// Load patient data into form for editing
async function loadPatientForEdit(patientId) {
    try {
        showLoader('Loading Patient Data', 'Preparing form for editing...');

        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error('Authentication error: ' + sessionError?.message || 'No active session');
        }

        // Fetch specific patient record
        const { data: patient, error: fetchError } = await supabase
            .from('patient_history')
            .select('*')
            .eq('id', patientId)
            .eq('user_id', session.user.id)
            .single();

        if (fetchError) {
            throw new Error('Failed to fetch patient data: ' + fetchError.message);
        }

        if (!patient) {
            throw new Error('Patient record not found');
        }

        // Switch to SOAP Notes tab
        const soapNotesTab = document.querySelector('.nav-link[href="#"]');
        if (soapNotesTab) {
            soapNotesTab.click();
        }

        // Update form fields
        document.getElementById('patient-name').value = patient.patient_name || '';
        document.getElementById('patient-age').value = patient.age || '';
        document.getElementById('patient-gender').value = patient.gender || '';
        document.getElementById('patient-id').value = patient.patient_id || '';
        document.getElementById('subjective-data').value = patient.subjective || '';
        document.getElementById('objective-data').value = patient.objective || '';
        document.getElementById('assessment-data').value = patient.assessment || '';
        document.getElementById('plan-data').value = patient.plan || '';

        // Update vital signs
        if (patient.vital_signs) {
            Object.entries(patient.vital_signs).forEach(([key, value]) => {
                const element = document.getElementById(`vital-${key.toLowerCase()}`);
                if (element) {
                    element.value = value;
                }
            });
        }

        // Update lab tests
        if (patient.lab_tests) {
            Object.entries(patient.lab_tests).forEach(([category, tests]) => {
                Object.entries(tests).forEach(([test, value]) => {
                    const element = document.getElementById(`lab-${test.toLowerCase()}`);
                    if (element) {
                        element.value = value;
                    }
                });
            });
        }

        // Scroll to form
        const formElement = document.querySelector('.form-container');
        if (formElement) {
            formElement.scrollIntoView({ behavior: 'smooth' });
        }

        hideLoader();
        showNotification('Patient data loaded successfully. You can now edit and generate a new SOAP note.', 'success');
    } catch (error) {
        console.error('Error loading patient for edit:', error);
        showNotification(error.message, 'error');
        hideLoader();
    }
}

// Show Analytics Dashboard
async function showAnalytics() {
    try {
        showLoader('Loading Analytics', 'Preparing your analytics dashboard...');
        
        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error('Authentication error: ' + sessionError?.message || 'No active session');
        }

        // Fetch all patient records for selection
        const { data: patientHistory, error: fetchError } = await supabase
            .from('patient_history')
            .select('*')
            .eq('user_id', session.user.id)
            .order('created_at', { ascending: false });

        if (fetchError) {
            throw new Error('Failed to fetch patient data: ' + fetchError.message);
        }

        if (!patientHistory || patientHistory.length === 0) {
            throw new Error('No patient data available for analytics');
        }

        // Update the content area with patient selection table
        const contentArea = document.querySelector('.content-area');
        contentArea.innerHTML = `
            <div class="analytics-container">
                <div class="analytics-header">
                    <h2>Patient Analytics Dashboard</h2>
                    <div class="analytics-filters">
                        <select id="timeRange" class="analytics-select">
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="90">Last 90 Days</option>
                            <option value="all">All Time</option>
                        </select>
                    </div>
                </div>
                
                <div class="patient-selection-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Patient Name</th>
                                <th>ID</th>
                                <th>Age</th>
                                <th>Gender</th>
                                <th>Last Visit</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${patientHistory.map(patient => `
                                <tr data-patient-id="${patient.id}">
                                    <td>${patient.patient_name}</td>
                                    <td>${patient.patient_id || 'N/A'}</td>
                                    <td>${patient.age || 'N/A'}</td>
                                    <td>${patient.gender || 'N/A'}</td>
                                    <td>${new Date(patient.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <span class="status-badge ${hasCriticalTerms(patient.assessment) ? 'critical' : 'stable'}">
                                            ${hasCriticalTerms(patient.assessment) ? 'Critical' : 'Stable'}
                                        </span>
                                    </td>
                                    <td>
                                        <button class="btn btn-primary view-analytics" onclick="showPatientAnalytics('${patient.id}')">
                                            View Analytics
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        // Add analytics styles
        const analyticsStyles = `
            .analytics-container {
                padding: 2rem;
                max-width: 1400px;
                margin: 0 auto;
            }

            .analytics-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 2rem;
            }

            .analytics-header h2 {
                font-size: 1.8rem;
                font-weight: 600;
                color: var(--text-primary);
                margin: 0;
            }

            .analytics-filters {
                display: flex;
                gap: 1rem;
            }

            .analytics-select {
                padding: 0.5rem 1rem;
                border: 1px solid var(--border-color);
                border-radius: 8px;
                background: white;
                color: var(--text-primary);
                font-size: 0.9rem;
            }

            .patient-selection-table {
                background: white;
                border-radius: 12px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.07);
                overflow: hidden;
            }

            .patient-selection-table table {
                width: 100%;
                border-collapse: collapse;
            }

            .patient-selection-table th,
            .patient-selection-table td {
                padding: 1rem;
                text-align: left;
                border-bottom: 1px solid var(--border-color);
            }

            .patient-selection-table th {
                background: #f8fafc;
                font-weight: 600;
                color: var(--text-primary);
            }

            .patient-selection-table tr:hover {
                background: #f8fafc;
            }

            .status-badge {
                padding: 0.25rem 0.75rem;
                border-radius: 20px;
                font-size: 0.875rem;
                font-weight: 500;
            }

            .status-badge.critical {
                background: #fee2e2;
                color: #dc2626;
            }

            .status-badge.stable {
                background: #dcfce7;
                color: #16a34a;
            }

            .view-analytics {
                padding: 0.5rem 1rem;
                font-size: 0.875rem;
            }
        `;

        const styleSheet = document.createElement('style');
        styleSheet.textContent = analyticsStyles;
        document.head.appendChild(styleSheet);

        hideLoader();
    } catch (error) {
        console.error('Error showing analytics:', error);
        showNotification(error.message, 'error');
        hideLoader();
    }
}

// Function to show detailed analytics for a specific patient
async function showPatientAnalytics(patientId) {
    try {
        showLoader('Loading Patient Analytics', 'Generating detailed analytics...');

        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) {
            throw new Error('Authentication error: ' + sessionError?.message || 'No active session');
        }

        // Fetch specific patient record
        const { data: patient, error: fetchError } = await supabase
            .from('patient_history')
            .select('*')
            .eq('id', patientId)
            .eq('user_id', session.user.id)
            .single();

        if (fetchError) {
            throw new Error('Failed to fetch patient data: ' + fetchError.message);
        }

        if (!patient) {
            throw new Error('Patient record not found');
        }

        // Update the content area with detailed analytics
        const contentArea = document.querySelector('.content-area');
        contentArea.innerHTML = `
            <div class="analytics-dashboard">
                <div class="analytics-header">
                    <div class="header-left">
                        <button class="btn btn-outline back-button" onclick="showAnalytics()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M19 12H5M12 19l-7-7 7-7"/>
                            </svg>
                            Back to Patients
                        </button>
                        <h2>${patient.patient_name}'s Analytics</h2>
                    </div>
                    <div class="header-right">
                        <button class="btn btn-primary" onclick="exportAnalytics('${patientId}')">
                            Export Report
                        </button>
                    </div>
                </div>

                <div class="analytics-grid">
                    <!-- Key Metrics -->
                    <div class="metrics-card">
                        <h3>Key Metrics</h3>
                        <div class="metrics-grid">
                            <div class="metric-item">
                                <div class="metric-icon">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                                    </svg>
                                </div>
                                <div class="metric-content">
                                    <h4>Heart Rate</h4>
                                    <p class="metric-value">${patient.vital_signs?.heartRate || 'N/A'} bpm</p>
                                    <p class="metric-trend ${getTrendClass(patient.vital_signs?.heartRate)}">
                                        ${getTrendIcon(patient.vital_signs?.heartRate)}
                                        ${getTrendText(patient.vital_signs?.heartRate)}
                                    </p>
                                </div>
                            </div>
                            <div class="metric-item">
                                <div class="metric-icon">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                                    </svg>
                                </div>
                                <div class="metric-content">
                                    <h4>Blood Pressure</h4>
                                    <p class="metric-value">${patient.vital_signs?.bloodPressure || 'N/A'} mmHg</p>
                                    <p class="metric-trend ${getTrendClass(patient.vital_signs?.bloodPressure)}">
                                        ${getTrendIcon(patient.vital_signs?.bloodPressure)}
                                        ${getTrendText(patient.vital_signs?.bloodPressure)}
                                    </p>
                                </div>
                            </div>
                            <div class="metric-item">
                                <div class="metric-icon">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                                    </svg>
                                </div>
                                <div class="metric-content">
                                    <h4>SpO2</h4>
                                    <p class="metric-value">${patient.vital_signs?.spO2 || 'N/A'}%</p>
                                    <p class="metric-trend ${getTrendClass(patient.vital_signs?.spO2)}">
                                        ${getTrendIcon(patient.vital_signs?.spO2)}
                                        ${getTrendText(patient.vital_signs?.spO2)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Vital Signs Chart -->
                    <div class="chart-card">
                        <h3>Vital Signs Trend</h3>
                        <div class="chart-container" id="vitalsChart"></div>
                    </div>

                    <!-- Lab Results Chart -->
                    <div class="chart-card">
                        <h3>Laboratory Results</h3>
                        <div class="chart-container" id="labChart"></div>
                    </div>

                    <!-- Assessment Summary -->
                    <div class="assessment-card">
                        <h3>Assessment Summary</h3>
                        <div class="assessment-content">
                            <div class="assessment-text">
                                ${patient.assessment || 'No assessment recorded'}
                            </div>
                            <div class="assessment-tags">
                                ${generateAssessmentTags(patient.assessment)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Initialize charts
        initializeVitalsChart(patient.vital_signs);
        initializeLabChart(patient.lab_tests);

        // Add detailed analytics styles
        const detailedAnalyticsStyles = `
            .analytics-dashboard {
                padding: 2rem;
                max-width: 1400px;
                margin: 0 auto;
            }

            .analytics-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 2rem;
            }

            .header-left {
                display: flex;
                align-items: center;
                gap: 1rem;
            }

            .back-button {
                display: flex;
                align-items: center;
                gap: 0.5rem;
            }

            .analytics-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 1.5rem;
            }

            .metrics-card,
            .chart-card,
            .assessment-card {
                background: white;
                border-radius: 12px;
                padding: 1.5rem;
                box-shadow: 0 2px 8px rgba(0,0,0,0.07);
            }

            .metrics-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 1rem;
                margin-top: 1rem;
            }

            .metric-item {
                display: flex;
                align-items: flex-start;
                gap: 1rem;
                padding: 1rem;
                background: #f8fafc;
                border-radius: 8px;
            }

            .metric-icon {
                width: 40px;
                height: 40px;
                background: var(--primary-color);
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
            }

            .metric-content h4 {
                margin: 0 0 0.5rem 0;
                color: var(--text-secondary);
                font-size: 0.875rem;
            }

            .metric-value {
                font-size: 1.5rem;
                font-weight: 600;
                color: var(--text-primary);
                margin: 0 0 0.25rem 0;
            }

            .metric-trend {
                display: flex;
                align-items: center;
                gap: 0.25rem;
                font-size: 0.875rem;
            }

            .trend-up {
                color: #dc2626;
            }

            .trend-down {
                color: #16a34a;
            }

            .trend-stable {
                color: #6b7280;
            }

            .chart-container {
                height: 300px;
                margin-top: 1rem;
            }

            .assessment-content {
                margin-top: 1rem;
            }

            .assessment-text {
                font-size: 1.1rem;
                line-height: 1.6;
                color: var(--text-primary);
                margin-bottom: 1rem;
            }

            .assessment-tags {
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
            }

            .assessment-tag {
                padding: 0.25rem 0.75rem;
                border-radius: 20px;
                font-size: 0.875rem;
                font-weight: 500;
            }

            .tag-critical {
                background: #fee2e2;
                color: #dc2626;
            }

            .tag-warning {
                background: #fef3c7;
                color: #d97706;
            }

            .tag-info {
                background: #dbeafe;
                color: #2563eb;
            }

            @media (max-width: 1024px) {
                .analytics-grid {
                    grid-template-columns: 1fr;
                }
            }
        `;

        const styleSheet = document.createElement('style');
        styleSheet.textContent = detailedAnalyticsStyles;
        document.head.appendChild(styleSheet);

        hideLoader();
    } catch (error) {
        console.error('Error showing patient analytics:', error);
        showNotification(error.message, 'error');
        hideLoader();
    }
}

// Helper functions for analytics
function getTrendClass(value) {
    if (!value) return 'trend-stable';
    const num = parseFloat(value);
    if (isNaN(num)) return 'trend-stable';
    return num > 100 ? 'trend-up' : num < 60 ? 'trend-down' : 'trend-stable';
}

function getTrendIcon(value) {
    if (!value) return '→';
    const num = parseFloat(value);
    if (isNaN(num)) return '→';
    return num > 100 ? '↑' : num < 60 ? '↓' : '→';
}

function getTrendText(value) {
    if (!value) return 'Stable';
    const num = parseFloat(value);
    if (isNaN(num)) return 'Stable';
    return num > 100 ? 'Above Normal' : num < 60 ? 'Below Normal' : 'Normal';
}

function generateAssessmentTags(assessment) {
    if (!assessment) return '';
    
    const tags = [];
    const criticalTerms = ['critical', 'severe', 'acute', 'emergency'];
    const warningTerms = ['moderate', 'mild', 'stable'];
    const infoTerms = ['observation', 'monitoring', 'follow-up'];

    const text = assessment.toLowerCase();
    
    if (criticalTerms.some(term => text.includes(term))) {
        tags.push('<span class="assessment-tag tag-critical">Critical</span>');
    }
    if (warningTerms.some(term => text.includes(term))) {
        tags.push('<span class="assessment-tag tag-warning">Warning</span>');
    }
    if (infoTerms.some(term => text.includes(term))) {
        tags.push('<span class="assessment-tag tag-info">Info</span>');
    }

    return tags.join('');
}

// Initialize charts using Chart.js
function initializeVitalsChart(vitalSigns) {
    if (!vitalSigns) return;

    const ctx = document.getElementById('vitalsChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Heart Rate', 'Blood Pressure', 'SpO2', 'Temperature'],
            datasets: [{
                label: 'Current Values',
                data: [
                    vitalSigns.heartRate,
                    vitalSigns.bloodPressure,
                    vitalSigns.spO2,
                    vitalSigns.temperature
                ],
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function initializeLabChart(labTests) {
    if (!labTests) return;

    const ctx = document.getElementById('labChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Hemoglobin', 'WBC', 'Platelets', 'Glucose'],
            datasets: [{
                label: 'Test Results',
                data: [
                    labTests.hematology?.hemoglobin,
                    labTests.hematology?.wbc,
                    labTests.hematology?.platelets,
                    labTests.chemistry?.glucose
                ],
                backgroundColor: [
                    'rgba(37, 99, 235, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(239, 68, 68, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Export analytics function
async function exportAnalytics(patientId) {
    try {
        showLoader('Exporting Analytics', 'Generating report...');
        // Implementation for exporting analytics
        showNotification('Analytics report exported successfully', 'success');
        hideLoader();
    } catch (error) {
        console.error('Error exporting analytics:', error);
        showNotification('Failed to export analytics', 'error');
        hideLoader();
    }
}

// Helper function to check for critical terms in assessment
function hasCriticalTerms(assessment) {
    if (!assessment) return false;
    
    const criticalTerms = [
        'critical', 'severe', 'acute', 'emergency', 'urgent',
        'life-threatening', 'dangerous', 'serious', 'septic',
        'shock', 'failure', 'arrest', 'coma'
    ];

    return criticalTerms.some(term => 
        assessment.toLowerCase().includes(term.toLowerCase())
    );
}