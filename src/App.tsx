import { useState, useEffect } from 'react'
import './App.css'
import { apiService } from './services/api'
import type { Ticket } from './services/api'
import { validateTicketFormat, createSampleTickets } from './utils/validation'
import type { ValidationResult } from './utils/validation'

type InputMethod = 'file' | 'manual'
type AppStep = 'input' | 'analyzer' | 'output'

function App() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [summary, setSummary] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string>('')
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [inputError, setInputError] = useState<string>('')
  const [selectedMethod, setSelectedMethod] = useState<string>('keyword')
  const [availableMethods, setAvailableMethods] = useState<string[]>(['keyword'])
  const [methodUsed, setMethodUsed] = useState<string>('')
  const [inputMethod, setInputMethod] = useState<InputMethod>('file')
  const [manualInput, setManualInput] = useState<string>('')
  const [healthStatus, setHealthStatus] = useState<'healthy' | 'unhealthy' | 'checking'>('checking')
  const [currentStep, setCurrentStep] = useState<AppStep>('input')

  useEffect(() => {
    const fetchMethods = async () => {
      try {
        const methodsData = await apiService.getAnalysisMethods()
        setAvailableMethods(methodsData.methods)
        setSelectedMethod(methodsData.default_method)
      } catch (err) {
        console.error('Failed to fetch analysis methods:', err)
      }
    }
    fetchMethods()
  }, [])

  // Health check polling
  useEffect(() => {
    const checkHealth = async () => {
      try {
        await apiService.healthCheck()
        setHealthStatus('healthy')
      } catch (err) {
        setHealthStatus('unhealthy')
        console.error('Health check failed:', err)
      }
    }

    // Initial health check
    checkHealth()

    // Poll health every 30 seconds
    const healthCheckInterval = setInterval(checkHealth, 30000)

    return () => clearInterval(healthCheckInterval)
  }, [])

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file type
      if (!file.name.toLowerCase().endsWith('.json')) {
        setInputError('Please upload a JSON file (.json)')
        setValidationResult(null)
        return
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setInputError('File size too large. Maximum 5MB allowed.')
        setValidationResult(null)
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const result = e.target?.result as string
          const parsedData = JSON.parse(result)
          
          // Validate ticket format
          const validation = validateTicketFormat(parsedData)
          setValidationResult(validation)
          
          if (validation.isValid) {
            setTickets(parsedData)
            setInputError('')
          } else {
            setInputError('')
            setTickets([])
          }
        } catch (err) {
          setInputError('Invalid JSON file. Please check your file syntax.')
          setValidationResult(null)
          setTickets([])
        }
      }
      reader.readAsText(file)
    }
  }

  const handleManualInput = () => {
    if (!manualInput.trim()) {
      setInputError('Please enter ticket data in JSON format')
      return
    }

    try {
      const parsedData = JSON.parse(manualInput)
      
      // Validate ticket format
      const validation = validateTicketFormat(parsedData)
      setValidationResult(validation)
      
      if (validation.isValid) {
        setTickets(parsedData)
        setInputError('')
      } else {
        setInputError('')
        setTickets([])
      }
    } catch (err) {
      setInputError('Invalid JSON format. Please check your syntax.')
      setValidationResult(null)
      setTickets([])
    }
  }

  const loadSampleData = () => {
    const sampleTickets = createSampleTickets()
    setTickets(sampleTickets)
    setManualInput(JSON.stringify(sampleTickets, null, 2))
    setError('')
    setValidationResult({ isValid: true, errors: [], warnings: [] })
  }

  const clearData = () => {
    setTickets([])
    setManualInput('')
    setError('')
    setInputError('')
    setValidationResult(null)
    setSummary('')
    setMethodUsed('')
    setCurrentStep('input')
    
    // Clear file input
    const fileInput = document.getElementById('file-upload') as HTMLInputElement
    if (fileInput) {
      fileInput.value = ''
    }
  }

  const nextStep = () => {
    if (currentStep === 'input' && tickets.length > 0) {
      setCurrentStep('analyzer')
    } else if (currentStep === 'analyzer') {
      setCurrentStep('output')
    }
  }

  const prevStep = () => {
    if (currentStep === 'output') {
      setCurrentStep('analyzer')
    } else if (currentStep === 'analyzer') {
      setCurrentStep('input')
    }
  }

  const goToStep = (step: AppStep) => {
    setCurrentStep(step)
  }

  const processTickets = async () => {
    if (tickets.length === 0) {
      setError('Please upload tickets first')
      return
    }

    setIsProcessing(true)
    setError('')
    
    try {
      const response = await apiService.processTickets(tickets, selectedMethod)
      setSummary(response.summary)
      setMethodUsed(response.method_used)
    } catch (err) {
      setError('Failed to process tickets. Please ensure the backend is running.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="app">
      {/* Loading Overlay */}
      {isProcessing && (
        <div className="loading-overlay">
          <div className="loading-content">
            <div className="loading-spinner"></div>
            <h2 className="loading-title">Analyzing Support Tickets</h2>
            <p className="loading-message">
              {selectedMethod === 'llm' 
                ? 'AI analysis in progress. This may take 1-2 minutes for comprehensive insights...'
                : 'Processing tickets using keyword analysis...'}
            </p>
            <div className="loading-details">
              <p>📊 Analyzing {tickets.length} tickets</p>
              <p>🔍 Method: {selectedMethod === 'llm' ? 'AI-Powered Analysis' : 'Keyword-Based Analysis'}</p>
              <p>⏱️ Please wait while we generate your weekly summary</p>
            </div>
          </div>
        </div>
      )}

      <header className="app-header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon">📊</div>
            <div className="brand-info">
              <h1 className="brand-title">Ticket Analyzer</h1>
              <span className="brand-subtitle">AI-Powered Support Intelligence</span>
            </div>
          </div>
          <div className="header-actions">
            <div className={`status-indicator ${healthStatus}`}>
              <span className={`status-dot ${healthStatus}`}></span>
              {healthStatus === 'healthy' && 'Backend Online'}
              {healthStatus === 'unhealthy' && 'Backend Offline'}
              {healthStatus === 'checking' && 'Connecting...'}
            </div>
          </div>
        </div>
      </header>
      
      <main className="main-content">
        {/* Combined Step Progress and Navigation */}
        <div className="step-header-container">
          {/* Step Progress Indicator */}
          <div className="step-progress">
            <div className={`step ${currentStep === 'input' ? 'active' : ''} ${tickets.length > 0 && currentStep !== 'input' ? 'completed' : ''}`}>
              <span className="step-number">{tickets.length > 0 && currentStep !== 'input' ? '' : '1'}</span>
              <span className="step-label">Input Data</span>
            </div>
            <div className={`step ${currentStep === 'analyzer' ? 'active' : ''} ${summary && currentStep === 'output' ? 'completed' : ''}`}>
              <span className="step-number">{summary && currentStep === 'output' ? '' : '2'}</span>
              <span className="step-label">Choose Method</span>
            </div>
            <div className={`step ${currentStep === 'output' ? 'active' : ''}`}>
              <span className="step-number">3</span>
              <span className="step-label">View Results</span>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="step-navigation">
            {currentStep !== 'input' && (
              <button onClick={prevStep} className="nav-button prev-button">
                ← Back
              </button>
            )}
            
            {currentStep === 'input' && (
              <button 
                onClick={nextStep} 
                disabled={tickets.length === 0}
                className={`nav-button next-button ${tickets.length === 0 ? 'disabled' : ''}`}
              >
                Next →
              </button>
            )}
            
            {currentStep === 'output' && (
              <button onClick={() => goToStep('input')} className="nav-button restart-button">
                🔄 New Analysis
              </button>
            )}
          </div>
        </div>

        {/* Step Content */}
        <div className="step-content">
          {currentStep === 'input' && (
            <section className="input-section">
              <h2>📝 Step 1: Input Ticket Data</h2>
              
              <div className="input-method-selector">
                <div className="method-tabs">
                  <button
                    className={`tab ${inputMethod === 'file' ? 'active' : ''}`}
                    onClick={() => setInputMethod('file')}
                  >
                    📁 File Upload
                  </button>
                  <button
                    className={`tab ${inputMethod === 'manual' ? 'active' : ''}`}
                    onClick={() => setInputMethod('manual')}
                  >
                    ✏️ Manual Input
                  </button>
                </div>
              </div>

              {inputMethod === 'file' && (
                <div className="file-upload-container">
                  {(tickets.length > 0 || inputError || validationResult) && (
                    <div className="file-upload-header">
                      <span className="file-upload-title">File Upload</span>
                      <button onClick={clearData} className="clear-button">
                        🗑️ Clear
                      </button>
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="file-input"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="file-upload-label">
                    📎 Choose JSON File or drag and drop
                    <span className="file-info">Only .json files up to 5MB</span>
                  </label>

                  {/* File validation feedback */}
                  {inputMethod === 'file' && inputError && (
                    <div className="validation-errors">
                      <h4>❌ Error:</h4>
                      <p>{inputError}</p>
                    </div>
                  )}

                  {inputMethod === 'file' && validationResult && !validationResult.isValid && (
                    <div className="validation-errors">
                      <h4>❌ Validation Errors:</h4>
                      <ul>
                        {validationResult.errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {inputMethod === 'file' && tickets.length > 0 && (
                    <div className="tickets-summary">
                      <div className="ticket-count">
                        ✓ {tickets.length} tickets loaded successfully
                      </div>
                      {validationResult?.warnings && validationResult.warnings.length > 0 && (
                        <div className="validation-warnings">
                          <h4>⚠️ Warnings:</h4>
                          <ul>
                            {validationResult.warnings.map((warning, index) => (
                              <li key={index}>{warning}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {inputMethod === 'manual' && (
                <div className="manual-input-container">
                  <div className="manual-input-header">
                    <label htmlFor="manual-tickets" className="manual-label">
                      Enter ticket data in JSON format:
                    </label>
                    <div className="manual-actions">
                      <button onClick={loadSampleData} className="sample-button">
                        📋 Load Sample Data
                      </button>
                      <button onClick={clearData} className="clear-button">
                        🗑️ Clear
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="manual-tickets"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    className="manual-textarea"
                    placeholder="Paste your JSON ticket data here or click 'Load Sample Data' to see the format..."
                    rows={12}
                  />
                  <button onClick={handleManualInput} className="parse-button">
                    ✓ Parse and Validate JSON
                  </button>

                  {/* Validation feedback right after parse button */}
                  {inputMethod === 'manual' && inputError && (
                    <div className="validation-errors">
                      <h4>❌ Error:</h4>
                      <p>{inputError}</p>
                    </div>
                  )}

                  {inputMethod === 'manual' && validationResult && !validationResult.isValid && (
                    <div className="validation-errors">
                      <h4>❌ Validation Errors:</h4>
                      <ul>
                        {validationResult.errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {inputMethod === 'manual' && tickets.length > 0 && (
                    <div className="tickets-summary">
                      <div className="ticket-count">
                        ✓ {tickets.length} tickets loaded successfully
                      </div>
                      {validationResult?.warnings && validationResult.warnings.length > 0 && (
                        <div className="validation-warnings">
                          <h4>⚠️ Warnings:</h4>
                          <ul>
                            {validationResult.warnings.map((warning, index) => (
                              <li key={index}>{warning}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {currentStep === 'analyzer' && (
            <section className="analysis-section">
              <h2>⚙️ Step 2: Choose Analysis Method</h2>
              <div className="data-preview">
                <p>📊 Ready to analyze <strong>{tickets.length} tickets</strong></p>
              </div>
              
              <div className="method-selection">
                <label htmlFor="analysis-method" className="method-label">
                  Analysis Method:
                </label>
                <select
                  id="analysis-method"
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="method-select"
                  disabled={isProcessing}
                >
                  {availableMethods.map((method) => (
                    <option key={method} value={method}>
                      {method === 'keyword' ? 'Keyword-based Analysis' : 
                       method === 'llm' ? 'AI-powered Analysis (Claude)' : 
                       method.charAt(0).toUpperCase() + method.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="method-description">
                {selectedMethod === 'keyword' && (
                  <p>
                    <strong>Keyword Analysis:</strong> Fast, deterministic analysis using predefined categories. 
                    Cost-effective and privacy-preserving.
                  </p>
                )}
                {selectedMethod === 'llm' && (
                  <p>
                    <strong>AI Analysis:</strong> Advanced analysis using Claude AI for nuanced insights, 
                    sentiment analysis, and strategic recommendations.
                  </p>
                )}
              </div>

              <button
                onClick={() => {
                  processTickets()
                  nextStep()
                }}
                disabled={isProcessing || tickets.length === 0}
                className="process-button"
              >
                {isProcessing ? 'Processing...' : `Generate Summary (${selectedMethod.toUpperCase()})`}
              </button>

              {error && (
                <div className="error">
                  {error}
                </div>
              )}
            </section>
          )}

          {currentStep === 'output' && (
            <section className="summary-section">
              <h2>📊 Step 3: Analysis Results</h2>
              {summary ? (
                <>
                  <div className="summary-header">
                    <div className="summary-info">
                      <span className="tickets-analyzed">
                        Analyzed {tickets.length} tickets
                      </span>
                      {methodUsed && (
                        <span className="method-badge">
                          {methodUsed === 'keyword' ? 'Keyword Analysis' : 
                           methodUsed === 'llm' ? 'AI Analysis' : methodUsed}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="summary-content">
                    <pre>{summary}</pre>
                  </div>
                </>
              ) : (
                <div className="no-results">
                  <p>No analysis results yet. Please go back and run the analysis.</p>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
