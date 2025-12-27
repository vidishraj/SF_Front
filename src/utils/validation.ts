import type { Ticket } from '../services/api'

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export interface TicketValidationError {
  ticketIndex: number
  field: string
  message: string
}

export function validateTicketFormat(data: any): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  // Check if data is an array
  if (!Array.isArray(data)) {
    errors.push('Data must be an array of tickets')
    return { isValid: false, errors, warnings }
  }

  if (data.length === 0) {
    errors.push('At least one ticket is required')
    return { isValid: false, errors, warnings }
  }

  // Validate each ticket
  data.forEach((ticket, index) => {
    validateSingleTicket(ticket, index, errors, warnings)
  })

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

function validateSingleTicket(ticket: any, index: number, errors: string[], warnings: string[]) {
  const ticketNum = index + 1

  // Check if ticket is an object
  if (typeof ticket !== 'object' || ticket === null) {
    errors.push(`Ticket ${ticketNum}: Must be an object`)
    return
  }

  // Required fields validation
  const requiredFields = [
    { field: 'id', type: 'number' },
    { field: 'customer_id', type: 'string' },
    { field: 'priority', type: 'string', values: ['low', 'medium', 'high'] },
    { field: 'status', type: 'string', values: ['open', 'resolved'] },
    { field: 'summary', type: 'string' }
  ]

  for (const { field, type, values } of requiredFields) {
    if (!(field in ticket)) {
      errors.push(`Ticket ${ticketNum}: Missing required field "${field}"`)
      continue
    }

    const value = ticket[field]
    
    if (type === 'number' && (typeof value !== 'number' || isNaN(value))) {
      errors.push(`Ticket ${ticketNum}: Field "${field}" must be a valid number`)
      continue
    }

    if (type === 'string' && typeof value !== 'string') {
      errors.push(`Ticket ${ticketNum}: Field "${field}" must be a string`)
      continue
    }

    if (values && !values.includes(value)) {
      errors.push(`Ticket ${ticketNum}: Field "${field}" must be one of: ${values.join(', ')}`)
    }
  }

  // Optional fields validation
  if ('created_at' in ticket) {
    if (typeof ticket.created_at !== 'string') {
      warnings.push(`Ticket ${ticketNum}: "created_at" should be a string (ISO date format recommended)`)
    } else if (ticket.created_at.trim() === '') {
      warnings.push(`Ticket ${ticketNum}: "created_at" is empty`)
    }
  }

  // Conversation validation
  if ('conversation' in ticket) {
    if (!Array.isArray(ticket.conversation)) {
      errors.push(`Ticket ${ticketNum}: "conversation" must be an array`)
    } else {
      ticket.conversation.forEach((message: any, msgIndex: number) => {
        validateConversationMessage(message, ticketNum, msgIndex + 1, errors, warnings)
      })
    }
  } else {
    warnings.push(`Ticket ${ticketNum}: No conversation data provided`)
  }

  // Summary validation
  if (ticket.summary && ticket.summary.length > 500) {
    warnings.push(`Ticket ${ticketNum}: Summary is very long (${ticket.summary.length} chars), consider shortening`)
  }
}

function validateConversationMessage(message: any, ticketNum: number, msgNum: number, errors: string[], warnings: string[]) {
  if (typeof message !== 'object' || message === null) {
    errors.push(`Ticket ${ticketNum}, Message ${msgNum}: Must be an object`)
    return
  }

  // Required message fields
  if (!('sender' in message)) {
    errors.push(`Ticket ${ticketNum}, Message ${msgNum}: Missing "sender" field`)
  } else if (!['customer', 'support'].includes(message.sender)) {
    errors.push(`Ticket ${ticketNum}, Message ${msgNum}: "sender" must be "customer" or "support"`)
  }

  if (!('message' in message)) {
    errors.push(`Ticket ${ticketNum}, Message ${msgNum}: Missing "message" field`)
  } else if (typeof message.message !== 'string') {
    errors.push(`Ticket ${ticketNum}, Message ${msgNum}: "message" must be a string`)
  }

  if (!('timestamp' in message)) {
    warnings.push(`Ticket ${ticketNum}, Message ${msgNum}: Missing "timestamp" field`)
  } else if (typeof message.timestamp !== 'string') {
    warnings.push(`Ticket ${ticketNum}, Message ${msgNum}: "timestamp" should be a string`)
  }
}

export function createSampleTickets(): Ticket[] {
  return [
    {
      id: 1,
      created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      customer_id: 'customer_001',
      priority: 'high',
      status: 'open',
      summary: 'Unable to access account after password reset',
      conversation: [
        {
          sender: 'customer',
          message: 'I reset my password but still cannot log in to my account.',
          timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ')
        },
        {
          sender: 'support',
          message: 'I will help you resolve this login issue. Let me check your account.',
          timestamp: new Date(Date.now() + 300000).toISOString().slice(0, 19).replace('T', ' ')
        }
      ]
    },
    {
      id: 2,
      created_at: new Date(Date.now() - 86400000).toISOString().slice(0, 19).replace('T', ' '),
      customer_id: 'customer_002',
      priority: 'medium',
      status: 'resolved',
      summary: 'Billing question about subscription charges',
      conversation: [
        {
          sender: 'customer',
          message: 'I see an unexpected charge on my billing. Can you explain what this is for?',
          timestamp: new Date(Date.now() - 86400000).toISOString().slice(0, 19).replace('T', ' ')
        },
        {
          sender: 'support',
          message: 'This charge is for your premium subscription upgrade last month.',
          timestamp: new Date(Date.now() - 86100000).toISOString().slice(0, 19).replace('T', ' ')
        },
        {
          sender: 'customer',
          message: 'Thank you for clarifying! That makes sense now.',
          timestamp: new Date(Date.now() - 86000000).toISOString().slice(0, 19).replace('T', ' ')
        }
      ]
    }
  ]
}