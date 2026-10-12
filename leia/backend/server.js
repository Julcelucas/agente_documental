
import express from 'express'

const app = express()
const PORT = 3000

app.use(express.json())

app.get('/', (req, res) => {
  res.json({
    nome: 'LEIA',
    descricao: 'Linguistic Evaluation & Intelligent Analysis',
    estado: 'Servidor ativo',
  })
})

app.get('/api/health', (req, res) => {
  res.json({
    sucesso: true,
    mensagem: 'API do LEIA está a funcionar.',
  })
})

app.listen(PORT, () => {
  console.log(`Servidor LEIA ativo em http://localhost:${PORT}`)
})
