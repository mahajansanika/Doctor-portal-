import { useState } from 'react'
import { collection, addDoc, Timestamp } from 'firebase/firestore'
import { db, auth } from '../firebase/config'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { validateSession } from '../firebase/sessionValidator'

interface Medicine {
  medicineName: string
  dosage: string
  frequency: string
  duration: string
}

interface PrescriptionFormProps {
  patientUID: string
  patientName: string
  onBack: () => void
}

export function PrescriptionForm({ patientUID, patientName, onBack }: PrescriptionFormProps) {
  const [diagnosis, setDiagnosis] = useState('')
  const [medicines, setMedicines] = useState<Medicine[]>([
    { medicineName: '', dosage: '', frequency: '', duration: '' }
  ])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addMedicine = () => {
    setMedicines([...medicines, { medicineName: '', dosage: '', frequency: '', duration: '' }])
  }

  const removeMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index))
  }

  const updateMedicine = (index: number, field: keyof Medicine, value: string) => {
    const updated = [...medicines]
    updated[index][field] = value
    setMedicines(updated)
  }

 const handleSubmit = async () => {
  try {
    setLoading(true)
    setError('')
    
    const filteredMedicines = medicines.filter(m => m.medicineName.trim() !== '')
    
    if (!diagnosis || filteredMedicines.length === 0) {
      setError('Please enter diagnosis and at least one medicine')
      return
    }

    const currentPatientStr = localStorage.getItem('currentPatient')
    if (!currentPatientStr) {
      throw new Error('No patient selected. Please access patient first.')
    }
    
    const currentPatient = JSON.parse(currentPatientStr)
    const doctorId = localStorage.getItem('doctorId')
    const doctorName = localStorage.getItem('doctorName')

    await addDoc(collection(db, 'prescriptions'), {
      patientCustomId: currentPatient.customId,
      patientUID: currentPatient.uid,
      patientName: currentPatient.name,
      patientPhone: currentPatient.phone,
      patientRelation: currentPatient.relation || 'Self',
      mainUserCustomId: currentPatient.mainUserCustomId || currentPatient.customId,
      
      doctorUID: doctorId,
      doctorName: doctorName,
      
      diagnosis,
      medicines: filteredMedicines,
      notes,
      
      createdAt: Timestamp.now(),
      status: 'Active'
    })

    await addDoc(collection(db, 'notifications'), {
      recipientUID: currentPatient.mainUserId || currentPatient.uid,
      recipientPhone: currentPatient.phone,
      type: 'prescription',
      title: 'New Prescription',
      message: `New prescription for ${currentPatient.name} (${currentPatient.relation || 'Self'})`,
      prescriptionFor: currentPatient.customId,
      read: false,
      createdAt: Timestamp.now()
    })

    console.log('✅ Prescription saved for:', currentPatient.customId, currentPatient.name)
    alert('✅ Prescription saved successfully!')
    onBack()
    
  } catch (err: any) {
    console.error('Prescription error:', err)
    setError(err.message)
  } finally {
    setLoading(false)
  }
}


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">New Prescription</h1>
            <p className="text-gray-600">Patient: {patientName}</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Diagnosis</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Enter diagnosis"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              rows={3}
            />
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Medications</CardTitle>
              <Button size="sm" onClick={addMedicine}>
                <Plus className="w-4 h-4 mr-1" /> Add Medicine
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {medicines.map((medicine, index) => (
              <div key={index} className="border rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Medicine {index + 1}</span>
                  {medicines.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMedicine(index)}
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Medicine name"
                    value={medicine.medicineName}
                    onChange={(e) => updateMedicine(index, 'medicineName', e.target.value)}
                  />
                  <Input
                    placeholder="Dosage (e.g., 500mg)"
                    value={medicine.dosage}
                    onChange={(e) => updateMedicine(index, 'dosage', e.target.value)}
                  />
                  <Input
                    placeholder="Frequency (e.g., Twice daily)"
                    value={medicine.frequency}
                    onChange={(e) => updateMedicine(index, 'frequency', e.target.value)}
                  />
                  <Input
                    placeholder="Duration (e.g., 7 days)"
                    value={medicine.duration}
                    onChange={(e) => updateMedicine(index, 'duration', e.target.value)}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Additional Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Clinical notes, advice, precautions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button onClick={handleSubmit} disabled={loading} className="flex-1">
            {loading ? 'Saving...' : 'Save Prescription'}
          </Button>
          <Button onClick={onBack} variant="outline">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
