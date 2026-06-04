/* ==========================================================================
   AuraBMI - Application Scripts
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements Selector Cache
    const htmlElement = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle');
    const historyBtn = document.getElementById('history-btn');
    const closeHistoryBtn = document.getElementById('close-history-btn');
    const historyModal = document.getElementById('history-modal');
    
    const unitMetricBtn = document.getElementById('btn-metric');
    const unitImperialBtn = document.getElementById('btn-imperial');
    const heightMetricContainer = document.querySelector('.metric-only');
    const heightImperialContainer = document.querySelector('.imperial-only');
    const heightUnitLabel = document.getElementById('height-unit-label');
    const weightUnitLabel = document.getElementById('weight-unit-label');
    
    const bmiForm = document.getElementById('bmi-form');
    const resultsPanel = document.getElementById('results-panel');
    const emptyView = document.getElementById('results-empty-view');
    const loadingView = document.getElementById('results-loading-view');
    const filledView = document.getElementById('results-filled-view');
    
    // Result displays
    const bmiValText = document.getElementById('res-bmi-val');
    const categoryBadge = document.getElementById('res-category-badge');
    const progressFill = document.getElementById('res-progress-fill');
    const statCurrWeight = document.getElementById('stat-curr-weight');
    const statIdealWeight = document.getElementById('stat-ideal-weight');
    const statHealthyRange = document.getElementById('stat-healthy-range');
    
    // SVG Gauge Elements
    const needle = document.getElementById('gauge-needle');
    const arcUnder = document.getElementById('gauge-arc-under');
    const arcNormal = document.getElementById('gauge-arc-normal');
    const arcOver = document.getElementById('gauge-arc-over');
    const arcObese = document.getElementById('gauge-arc-obese');
    
    // Tab Elements
    const recTabButtons = document.querySelectorAll('.rec-tab-btn');
    const recTabPanes = document.querySelectorAll('.rec-tab-pane');
    const dietRecList = document.getElementById('diet-rec-list');
    const exerciseRecList = document.getElementById('exercise-rec-list');
    const lifestyleRecList = document.getElementById('lifestyle-rec-list');
    
    // History Panel Elements
    const historyEmptyState = document.getElementById('history-empty-state');
    const historyListContainer = document.getElementById('history-list-container');
    const historyCountText = document.getElementById('history-count-text');
    const historyItemsList = document.getElementById('history-items-list');
    const clearHistoryBtn = document.getElementById('btn-clear-history');
    
    // Action Buttons
    const saveLogBtn = document.getElementById('btn-save-log');
    const exportPdfBtn = document.getElementById('btn-export-pdf');
    const shareBtn = document.getElementById('btn-share');
    
    // Toast Elements
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    // State Variables
    let currentUnitSystem = 'metric'; // 'metric' or 'imperial'
    let calculatedData = null; // Holds the current active calculation results
    let history = JSON.parse(localStorage.getItem('aurabmi_history')) || [];
    /* ==========================================================================
       1. Light / Dark Theme Customizer
       ========================================================================== */
    const initTheme = () => {
        const savedTheme = localStorage.getItem('aurabmi_theme');
        if (savedTheme) {
            htmlElement.setAttribute('data-theme', savedTheme);
        } else {
            const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            htmlElement.setAttribute('data-theme', systemPrefersDark ? 'dark' : 'light');
        }
    };
    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('aurabmi_theme', newTheme);
    });
    initTheme();
    /* ==========================================================================
       2. Unit System Selection (Metric vs Imperial)
       ========================================================================== */
    const switchUnitSystem = (system) => {
        if (currentUnitSystem === system) return;
        currentUnitSystem = system;
        // Toggle buttons active classes
        if (system === 'metric') {
            unitMetricBtn.classList.add('active');
            unitImperialBtn.classList.remove('active');
            
            // Show Metric height input, hide Imperial height input
            heightMetricContainer.classList.remove('hidden');
            heightImperialContainer.classList.add('hidden');
            
            // Labels
            heightUnitLabel.textContent = 'cm';
            weightUnitLabel.textContent = 'kg';
            
            // Reset fields attributes
            document.getElementById('height-metric').setAttribute('required', 'true');
            document.getElementById('height-ft').removeAttribute('required');
            document.getElementById('height-in').removeAttribute('required');
            document.getElementById('weight-input').placeholder = 'e.g. 70';
        } else {
            unitImperialBtn.classList.add('active');
            unitMetricBtn.classList.remove('active');
            
            // Show Imperial height input, hide Metric height input
            heightMetricContainer.classList.add('hidden');
            heightImperialContainer.classList.remove('hidden');
            
            // Labels
            heightUnitLabel.textContent = 'ft / in';
            weightUnitLabel.textContent = 'lbs';
            
            // Reset fields attributes
            document.getElementById('height-metric').removeAttribute('required');
            document.getElementById('height-ft').setAttribute('required', 'true');
            document.getElementById('height-in').setAttribute('required', 'true');
            document.getElementById('weight-input').placeholder = 'e.g. 154';
        }
        // Clear existing values & errors when switching unit systems
        clearErrors();
        resetFormInputs();
    };
    unitMetricBtn.addEventListener('click', () => switchUnitSystem('metric'));
    unitImperialBtn.addEventListener('click', () => switchUnitSystem('imperial'));
    /* ==========================================================================
       3. Health Recommendation Generator
       ========================================================================== */
    const getRecommendations = (category, gender) => {
        const recommendations = {
            underweight: {
                diet: [
                    "Focus on nutrient-dense foods: incorporate nuts, avocados, seeds, and healthy oils into daily meals.",
                    "Eat smaller, more frequent meals throughout the day (5-6 meals).",
                    "Increase calorie intake with quality proteins: chicken, fish, eggs, tofu, and legumes.",
                    "Consider consuming protein-rich smoothies or shakes in between meals."
                ],
                exercise: [
                    "Prioritize resistance and strength training to build muscle mass rather than fat.",
                    "Limit heavy cardiovascular training to prevent burning excess calories.",
                    "Focus on compound movements: squats, deadlifts, and overhead presses, 3 times a week.",
                    "Ensure adequate rest (at least 48 hours between training the same muscle groups)."
                ],
                lifestyle: [
                    "Prioritize quality sleep of 7-9 hours to promote muscle repair and hormone regulation.",
                    "Track your daily calorie and macronutrient intake to ensure a consistent surplus.",
                    "Consult a dietitian to create a structured healthy weight gain plan.",
                    "Stay hydrated, but avoid drinking large amounts of water immediately before meals."
                ]
            },
            normal: {
                diet: [
                    "Maintain a balanced diet rich in whole foods: vegetables, fruits, lean protein, and whole grains.",
                    "Control portion sizes to sustain current energy expenditure needs.",
                    "Incorporate healthy fats such as olive oil, nuts, and fish rich in Omega-3.",
                    "Limit refined sugars, heavily processed foods, and high-calorie sugary beverages."
                ],
                exercise: [
                    "Aim for at least 150 minutes of moderate aerobic activity or 75 minutes of vigorous activity weekly.",
                    "Include strength training workouts at least 2 times per week targeting all major muscle groups.",
                    "Incorporate flexibility and mobility work like yoga or dynamic stretching.",
                    "Vary your workouts to challenge different muscle groups and prevent plateaus."
                ],
                lifestyle: [
                    "Ensure consistent sleep patterns; aim for 7-8 hours per night.",
                    "Monitor hydration by drinking at least 2-3 liters of water daily.",
                    "Schedule regular medical check-ups to track blood pressure, cholesterol, and metabolic health.",
                    "Manage stress through mindfulness, meditation, or hobbies."
                ]
            },
            overweight: {
                diet: [
                    "Establish a moderate caloric deficit (typically 300-500 kcal below maintenance).",
                    "Prioritize high-fiber foods (vegetables, oats, beans) to increase satiety and fullness.",
                    "Consume lean proteins with every meal to preserve muscle mass during weight loss.",
                    "Be mindful of liquid calories: switch to water, herbal tea, or black coffee."
                ],
                exercise: [
                    "Combine cardiovascular exercise (running, cycling, swimming) with strength training.",
                    "Aim for 200-300 minutes of moderate-intensity physical activity per week.",
                    "Incorporate High-Intensity Interval Training (HIIT) to boost metabolic rate.",
                    "Increase daily non-exercise physical activity (NEAT), such as taking the stairs or walking."
                ],
                lifestyle: [
                    "Keep a food diary or use tracking apps to build awareness of eating habits.",
                    "Practice mindful eating: eat slowly, chew thoroughly, and avoid distractions during meals.",
                    "Avoid sleep deprivation, as it disrupts hunger hormones (ghrelin and leptin).",
                    "Focus on steady, sustainable weight loss (0.5 to 1 kg / 1 to 2 lbs per week)."
                ]
            },
            obese: {
                diet: [
                    "Adopt a structured, nutrient-dense diet emphasizing portion control and fresh ingredients.",
                    "Significantly reduce intake of ultra-processed foods, refined grains, and saturated fats.",
                    "Consult with a registered dietitian or healthcare provider for a customized meal program.",
                    "Increase dietary fiber to help manage glucose levels and cravings."
                ],
                exercise: [
                    "Start with low-impact cardiovascular activities to protect joints, such as walking, cycling, or water aerobics.",
                    "Gradually build stamina before introducing moderate strength or resistance exercises.",
                    "Break active periods into manageable chunks (e.g., three 10-minute walks per day).",
                    "Always consult a physician before beginning any new, high-intensity exercise program."
                ],
                lifestyle: [
                    "Focus on overall health improvements (mobility, cardiovascular health) rather than just scale weight.",
                    "Build a support system (friends, family, or health groups) to help stay accountable.",
                    "Monitor blood pressure and blood sugar levels regularly.",
                    "Incorporate behavioral therapy or coaching to address emotional or stress-related eating."
                ]
            }
        };
        return recommendations[category] || recommendations.normal;
    };
    /* ==========================================================================
       4. Real-time Logic & Computations
       ========================================================================== */
    const calculateBMI = (heightVal, weightVal, unitSystem) => {
        let bmi = 0;
        let heightMeters = 0;
        
        if (unitSystem === 'metric') {
            heightMeters = heightVal / 100;
            bmi = weightVal / (heightMeters * heightMeters);
        } else {
            // weightVal is in lbs, heightVal is in inches
            bmi = 703 * (weightVal / (heightVal * heightVal));
            heightMeters = (heightVal * 2.54) / 100; // converted to meters for weight range formulas
        }
        bmi = parseFloat(bmi.toFixed(1));
        // Define Category
        let category = 'normal';
        let badgeText = 'Normal Weight';
        let badgeClass = 'green';
        
        if (bmi < 18.5) {
            category = 'underweight';
            badgeText = 'Underweight';
            badgeClass = 'blue';
        } else if (bmi >= 18.5 && bmi < 25) {
            category = 'normal';
            badgeText = 'Normal Weight';
            badgeClass = 'green';
        } else if (bmi >= 25 && bmi < 30) {
            category = 'overweight';
            badgeText = 'Overweight';
            badgeClass = 'orange';
        } else {
            category = 'obese';
            badgeText = 'Obese';
            badgeClass = 'red';
        }
        // Healthy weight range calculations (BMI 18.5 to 24.9)
        const healthyMinKg = 18.5 * (heightMeters * heightMeters);
        const healthyMaxKg = 24.9 * (heightMeters * heightMeters);
        
        // Ideal weight calculation (middle of range: BMI 21.7)
        const idealKg = 21.7 * (heightMeters * heightMeters);
        let idealStr = '';
        let rangeStr = '';
        let currentWeightStr = '';
        if (unitSystem === 'metric') {
            currentWeightStr = `${weightVal} kg`;
            idealStr = `${idealKg.toFixed(1)} kg`;
            rangeStr = `${healthyMinKg.toFixed(1)} - ${healthyMaxKg.toFixed(1)} kg`;
        } else {
            // Convert back to imperial
            const weightLbs = weightVal;
            const idealLbs = idealKg * 2.20462;
            const minLbs = healthyMinKg * 2.20462;
            const maxLbs = healthyMaxKg * 2.20462;
            currentWeightStr = `${weightLbs} lbs`;
            idealStr = `${idealLbs.toFixed(1)} lbs`;
            rangeStr = `${minLbs.toFixed(1)} - ${maxLbs.toFixed(1)} lbs`;
        }
        return {
            bmi,
            category,
            badgeText,
            badgeClass,
            currentWeightStr,
            idealStr,
            rangeStr
        };
    };
    /* ==========================================================================
       5. SVG Gauge & Progress Fill Updater
       ========================================================================== */
    const updateVisualGauge = (bmi, category) => {
        // Map BMI 15 -> 40 to 0 -> 180 degrees
        let deg = 0;
        if (bmi <= 15) {
            deg = 0;
        } else if (bmi >= 40) {
            deg = 180;
        } else {
            deg = ((bmi - 15) / (40 - 15)) * 180;
        }
        // Apply needle rotation
        needle.style.transform = `rotate(${deg - 90}deg)`;
        // Reset highlight states on arcs
        arcUnder.setAttribute('opacity', '0.3');
        arcNormal.setAttribute('opacity', '0.3');
        arcOver.setAttribute('opacity', '0.3');
        arcObese.setAttribute('opacity', '0.3');
        // Highlight selected category arc
        if (category === 'underweight') {
            arcUnder.setAttribute('opacity', '1.0');
        } else if (category === 'normal') {
            arcNormal.setAttribute('opacity', '1.0');
        } else if (category === 'overweight') {
            arcOver.setAttribute('opacity', '1.0');
        } else if (category === 'obese') {
            arcObese.setAttribute('opacity', '1.0');
        }
        // Linear Progress Fill calculation
        // Map BMI 15 -> 40 to 0% -> 100%
        let fillPercent = 0;
        if (bmi <= 15) {
            fillPercent = 0;
        } else if (bmi >= 40) {
            fillPercent = 100;
        } else {
            fillPercent = ((bmi - 15) / (40 - 15)) * 100;
        }
        
        progressFill.style.width = `${fillPercent}%`;
    };
    /* ==========================================================================
       6. UI Recommendations Tabs Control
       ========================================================================== */
    recTabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');
            
            // Remove active classes
            recTabButtons.forEach(btn => btn.classList.remove('active'));
            recTabPanes.forEach(pane => pane.classList.remove('active'));
            
            // Add active class to clicked tab and targeted pane
            button.classList.add('active');
            document.getElementById(`pane-${targetTab}`).classList.add('active');
        });
    });
    const populateRecommendationsList = (container, items) => {
        container.innerHTML = '';
        items.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item;
            container.appendChild(li);
        });
    };
    /* ==========================================================================
       7. Form Submission & Input Validation
       ========================================================================== */
    const clearErrors = () => {
        const errorContainers = document.querySelectorAll('.input-field-container');
        errorContainers.forEach(container => container.classList.remove('invalid'));
    };
    const resetFormInputs = () => {
        document.getElementById('height-metric').value = '';
        document.getElementById('height-ft').value = '';
        document.getElementById('height-in').value = '';
        document.getElementById('weight-input').value = '';
        document.getElementById('age-input').value = '';
    };
    const validateInputs = () => {
        clearErrors();
        let isValid = true;
        const ageInput = document.getElementById('age-input');
        const ageVal = parseInt(ageInput.value);
        if (isNaN(ageVal) || ageVal < 2 || ageVal > 120) {
            ageInput.parentElement.classList.add('invalid');
            isValid = false;
        }
        const weightInput = document.getElementById('weight-input');
        const weightVal = parseFloat(weightInput.value);
        if (isNaN(weightVal) || weightVal < 5 || weightVal > 500) {
            weightInput.parentElement.classList.add('invalid');
            isValid = false;
        }
        if (currentUnitSystem === 'metric') {
            const heightMetricInput = document.getElementById('height-metric');
            const heightVal = parseFloat(heightMetricInput.value);
            if (isNaN(heightVal) || heightVal < 50 || heightVal > 300) {
                heightMetricInput.parentElement.classList.add('invalid');
                isValid = false;
            }
        } else {
            const ftInput = document.getElementById('height-ft');
            const inInput = document.getElementById('height-in');
            const ftVal = parseInt(ftInput.value);
            const inVal = parseInt(inInput.value);
            let imperialHeightValid = true;
            if (isNaN(ftVal) || ftVal < 1 || ftVal > 9) {
                imperialHeightValid = false;
            }
            if (isNaN(inVal) || inVal < 0 || inVal > 11) {
                imperialHeightValid = false;
            }
            if (!imperialHeightValid) {
                ftInput.parentElement.parentElement.classList.add('invalid');
                isValid = false;
            }
        }
        return isValid;
    };
    bmiForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!validateInputs()) return;
        // Collect form data
        const gender = document.querySelector('input[name="gender"]:checked').value;
        const age = parseInt(document.getElementById('age-input').value);
        const weight = parseFloat(document.getElementById('weight-input').value);
        
        let height = 0;
        if (currentUnitSystem === 'metric') {
            height = parseFloat(document.getElementById('height-metric').value);
        } else {
            const ft = parseInt(document.getElementById('height-ft').value);
            const inch = parseInt(document.getElementById('height-in').value);
            height = (ft * 12) + inch;
        }
        // Show Loading State
        emptyView.classList.add('hidden');
        filledView.classList.add('hidden');
        loadingView.classList.remove('hidden');
        resultsPanel.classList.remove('empty-state');
        // Simulate analytical report generation for UX feel
        setTimeout(() => {
            // Process calculation logic
            calculatedData = calculateBMI(height, weight, currentUnitSystem);
            calculatedData.age = age;
            calculatedData.gender = gender;
            calculatedData.heightVal = height;
            calculatedData.weightVal = weight;
            // Populate text elements in filling view
            bmiValText.textContent = calculatedData.bmi;
            categoryBadge.className = `category-badge ${calculatedData.badgeClass}`;
            categoryBadge.textContent = calculatedData.badgeText;
            statCurrWeight.textContent = calculatedData.currentWeightStr;
            statIdealWeight.textContent = calculatedData.idealStr;
            statHealthyRange.textContent = calculatedData.rangeStr;
            // Populate Recommendations List dynamically
            const recs = getRecommendations(calculatedData.category, gender);
            populateRecommendationsList(dietRecList, recs.diet);
            populateRecommendationsList(exerciseRecList, recs.exercise);
            populateRecommendationsList(lifestyleRecList, recs.lifestyle);
            // Trigger visual transitions
            loadingView.classList.add('hidden');
            filledView.classList.remove('hidden');
            
            // Allow layout render before needle rotation animation triggers
            setTimeout(() => {
                updateVisualGauge(calculatedData.bmi, calculatedData.category);
            }, 50);
        }, 600);
    });
    // Reset Action Handler
    document.getElementById('btn-reset').addEventListener('click', () => {
        resetFormInputs();
        clearErrors();
        
        // Return results panel to initial empty state
        filledView.classList.add('hidden');
        loadingView.classList.add('hidden');
        emptyView.classList.remove('hidden');
        resultsPanel.classList.add('empty-state');
        calculatedData = null;
    });
    /* ==========================================================================
       8. Toast Notification Utility
       ========================================================================== */
    const showToast = (message) => {
        toastMessage.textContent = message;
        toast.classList.remove('hidden');
        
        // Slide away/close toast after 3 seconds
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    };
    /* ==========================================================================
       9. Calculations History Log (Local Storage)
       ========================================================================== */
    const renderHistory = () => {
        historyItemsList.innerHTML = '';
        if (history.length === 0) {
            historyEmptyState.classList.remove('hidden');
            historyListContainer.classList.add('hidden');
            historyCountText.textContent = '0 logs saved';
            return;
        }
        historyEmptyState.classList.add('hidden');
        historyListContainer.classList.remove('hidden');
        historyCountText.textContent = `${history.length} ${history.length === 1 ? 'log' : 'logs'} saved`;
        // Render each card, descending order (latest calculations first)
        history.slice().reverse().forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-card';
            
            const heightLabel = item.unitSystem === 'metric' ? `${item.heightVal} cm` : `${Math.floor(item.heightVal / 12)}'${item.heightVal % 12}"`;
            const weightLabel = item.unitSystem === 'metric' ? `${item.weightVal} kg` : `${item.weightVal} lbs`;
            
            // Map score color category class
            let scoreColorClass = 'green';
            if (item.category === 'underweight') scoreColorClass = 'blue';
            else if (item.category === 'overweight') scoreColorClass = 'orange';
            else if (item.category === 'obese') scoreColorClass = 'red';
            li.innerHTML = `
                <div class="history-card-left">
                    <span class="history-card-meta">${item.date} • ${item.gender.toUpperCase()} (${item.age}y)</span>
                    <span class="history-card-stats">Height: <strong>${heightLabel}</strong> • Weight: <strong>${weightLabel}</strong></span>
                </div>
                <div class="history-card-right">
                    <span class="history-card-score ${scoreColorClass}">${item.bmi}</span>
                    <button type="button" class="btn-delete-item" data-id="${item.id}" aria-label="Delete log entry">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
            
            historyItemsList.appendChild(li);
        });
        // Add event listeners to delete buttons
        const deleteButtons = historyItemsList.querySelectorAll('.btn-delete-item');
        deleteButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const logId = parseInt(e.currentTarget.getAttribute('data-id'));
                deleteHistoryLog(logId);
            });
        });
    };
    const saveHistoryLog = () => {
        if (!calculatedData) return;
        const newLog = {
            id: Date.now(),
            date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
            gender: calculatedData.gender,
            age: calculatedData.age,
            heightVal: calculatedData.heightVal,
            weightVal: calculatedData.weightVal,
            bmi: calculatedData.bmi,
            category: calculatedData.category,
            unitSystem: currentUnitSystem
        };
        history.push(newLog);
        localStorage.setItem('aurabmi_history', JSON.stringify(history));
        showToast("Log successfully saved to history!");
        renderHistory();
    };
    const deleteHistoryLog = (id) => {
        history = history.filter(item => item.id !== id);
        localStorage.setItem('aurabmi_history', JSON.stringify(history));
        showToast("Log removed.");
        renderHistory();
    };
    const clearAllHistory = () => {
        if (confirm("Are you sure you want to permanently clear all computation logs?")) {
            history = [];
            localStorage.removeItem('aurabmi_history');
            showToast("All logs cleared.");
            renderHistory();
        }
    };
    // Dialog Modal Action bindings
    historyBtn.addEventListener('click', () => {
        renderHistory();
        historyModal.showModal();
    });
    closeHistoryBtn.addEventListener('click', () => {
        historyModal.close();
    });
    // Close modal if user clicks backdrop container
    historyModal.addEventListener('click', (e) => {
        const dialogDimensions = historyModal.getBoundingClientRect();
        if (
            e.clientX < dialogDimensions.left ||
            e.clientX > dialogDimensions.right ||
            e.clientY < dialogDimensions.top ||
            e.clientY > dialogDimensions.bottom
        ) {
            historyModal.close();
        }
    });
    saveLogBtn.addEventListener('click', saveHistoryLog);
    clearHistoryBtn.addEventListener('click', clearAllHistory);
    /* ==========================================================================
       10. PDF Report Export (html2pdf.js)
       ========================================================================== */
    const exportResultsPDF = () => {
        if (!calculatedData) return;
        // Cache document title or set target element
        const element = document.getElementById('pdf-report-container');
        
        // Show report header container for printable PDF layout
        const pdfHeader = document.querySelector('.report-pdf-header');
        const dateString = document.getElementById('report-date-string');
        
        pdfHeader.classList.remove('hidden');
        dateString.textContent = new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        // Set configuration options for html2pdf
        const opt = {
            margin:       15,
            filename:     `AuraBMI_Health_Report_${Date.now()}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { 
                scale: 2, 
                useCORS: true, 
                backgroundColor: htmlElement.getAttribute('data-theme') === 'dark' ? '#0a0f1d' : '#f1f5f9'
            },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        // Run pdf rendering process
        html2pdf().set(opt).from(element).save().then(() => {
            // Hide report header overlay when printing finishes
            pdfHeader.classList.add('hidden');
            showToast("Report successfully exported as PDF!");
        }).catch((err) => {
            pdfHeader.classList.add('hidden');
            showToast("Failed to generate PDF. Please try again.");
            console.error(err);
        });
    };
    exportPdfBtn.addEventListener('click', exportResultsPDF);
    /* ==========================================================================
       11. Results Share Trigger (Web Share API)
       ========================================================================== */
    const shareResults = () => {
        if (!calculatedData) return;
        const shareText = `AuraBMI Report summary:\nBMI Score: ${calculatedData.bmi}\nCategory: ${calculatedData.badgeText}\nHealthy Weight Range: ${calculatedData.rangeStr}\nIdeal Weight: ${calculatedData.idealStr}\nAnalyze your health metrics on AuraBMI.`;
        
        if (navigator.share) {
            navigator.share({
                title: 'AuraBMI Health Profile',
                text: shareText,
                url: window.location.href
            }).then(() => {
                showToast("Results shared successfully!");
            }).catch((err) => {
                // User cancelled sharing or error occurred - ignore
                console.log("Sharing cancelled or error: ", err);
            });
        } else {
            // Clipboard fallback
            navigator.clipboard.writeText(`${shareText}\nLink: ${window.location.href}`).then(() => {
                showToast("Report summary copied to clipboard!");
            }).catch(() => {
                showToast("Could not copy report summary automatically.");
            });
        }
    };
    shareBtn.addEventListener('click', shareResults);
});
