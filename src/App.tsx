import { useState, useEffect } from 'react'
import './App.css'
import { apiService } from './services/api'
import type { Ticket } from './services/api'

function App() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [summary, setSummary] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string>('')
  const [selectedMethod, setSelectedMethod] = useState<string>('keyword')
  const [availableMethods, setAvailableMethods] = useState<string[]>(['keyword'])
  const [methodUsed, setMethodUsed] = useState<string>('')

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

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const result = e.target?.result as string
          const parsedTickets = JSON.parse(result)
          setTickets(parsedTickets)
          setError('')
        } catch (err) {
          setError('Invalid JSON file format')
        }
      }
      reader.readAsText(file)
    }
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
      <header>
        <h1>Customer Support Ticket Analyzer</h1>
        <p>Upload and process customer support tickets to generate weekly summaries</p>
      </header>
      
      <main>
        <section className="upload-section">
          <h2>Upload Tickets</h2>
          <input
            type="file"
            accept=".json"
            onChange={handleFileUpload}
            className="file-input"
          />
          {tickets.length > 0 && (
            <p className="ticket-count">
              {tickets.length} tickets loaded
            </p>
          )}
        </section>

        <section className="analysis-section">
          <h2>Analysis Configuration</h2>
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
            onClick={processTickets}
            disabled={isProcessing || tickets.length === 0}
            className="process-button"
          >
            {isProcessing ? 'Processing...' : `Generate Summary (${selectedMethod.toUpperCase()})`}
          </button>
        </section>

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {summary && (
          <section className="summary-section">
            <div className="summary-header">
              <h2>Weekly Summary</h2>
              {methodUsed && (
                <span className="method-badge">
                  Generated using: {methodUsed === 'keyword' ? 'Keyword Analysis' : 
                                   methodUsed === 'llm' ? 'AI Analysis' : methodUsed}
                </span>
              )}
            </div>
            <div className="summary-content">
              <pre>{summary}</pre>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
