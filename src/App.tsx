import { useState } from 'react'
import './App.css'
import { apiService, Ticket } from './services/api'

function App() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [summary, setSummary] = useState<string>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string>('')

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
      const response = await apiService.processTickets(tickets)
      setSummary(response.summary)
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

        <section className="process-section">
          <button
            onClick={processTickets}
            disabled={isProcessing || tickets.length === 0}
            className="process-button"
          >
            {isProcessing ? 'Processing...' : 'Generate Summary'}
          </button>
        </section>

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {summary && (
          <section className="summary-section">
            <h2>Weekly Summary</h2>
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
