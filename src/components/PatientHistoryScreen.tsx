import { useState, useEffect } from 'react'
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { ArrowLeft, FileText, User, Phone, Droplet, Activity } from 'lucide-react'

interface PatientHistoryScreenProps {
  onBack: () => void
  selectedLanguage: string
  onLanguageSelect: (lang: string) => void
}

export function PatientHistoryScreen({ onBack }: PatientHistoryScreenProps) {
  const [patientData, setPatientData] = useState<any>(null)
  const [prescriptions, setPrescriptions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadPatientData()
  }, [])

  const loadPatientData = async () => {
    try {
      setLoading(true)
      
      const patientDataStr = localStorage.getItem('currentPatient')
      if (!patientDataStr) {
        setError('No patient data found. Please access patient first.')
        return
      }

      const patient = JSON.parse(patientDataStr)
      setPatientData(patient)

      const prescQuery = query(
        collection(db, 'prescriptions'),
        where('patientCustomId', '==', patient.customId),
        orderBy('createdAt', 'desc')
      )

      const prescSnapshot = await getDocs(prescQuery)
      const prescList = prescSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      setPrescriptions(prescList)
      console.log(`✅ Loaded patient: ${patient.name} (${patient.customId})`)
      console.log(`✅ Found ${prescList.length} prescriptions`)
      
    } catch (err: any) {
      console.error('Error loading patient data:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading patient data...</p>
        </div>
      </div>
    )
  }

  if (error || !patientData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
          <Button variant="ghost" onClick={onBack} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6">
              <p className="text-red-800">{error || 'No patient data available'}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <h1 className="text-2xl font-bold">Patient Medical History</h1>
          <div className="w-20"></div>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-semibold">{patientData.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Patient ID</p>
                <p className="font-semibold">{patientData.customId}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Age</p>
                <p className="font-semibold">{patientData.age} years</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Relation</p>
                <p className="font-semibold">{patientData.relation || 'Self'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-semibold flex items-center gap-1">
                  <Phone className="w-4 h-4" />
                  {patientData.phone}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Blood Group</p>
                <p className="font-semibold flex items-center gap-1">
                  <Droplet className="w-4 h-4" />
                  {patientData.bloodGroup}
                </p>
              </div>
            </div>
            
            {patientData.chronicDiseases?.length > 0 && (
              <div>
                <p className="text-sm text-gray-600 mb-2">Medical Conditions</p>
                <div className="flex flex-wrap gap-2">
                  {patientData.chronicDiseases.map((condition: string, idx: number) => (
                    <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                      {condition}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {patientData.allergies?.length > 0 && (
              <div>
                <p className="text-sm text-gray-600 mb-2">Allergies</p>
                <div className="flex flex-wrap gap-2">
                  {patientData.allergies.map((allergy: string, idx: number) => (
                    <span key={idx} className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Prescription History ({prescriptions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {prescriptions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No prescriptions found for this patient</p>
                <p className="text-sm mt-2">Patient ID: {patientData.customId}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {prescriptions.map((prescription: any) => (
                  <Card key={prescription.id} className="border-blue-200">
                    <CardContent className="p-4">
                      <div className="flex justify-between mb-3">
                        <div>
                          <p className="font-semibold text-blue-600">
                            {prescription.doctorName || 'Doctor'}
                          </p>
                          <p className="text-sm text-gray-600">
                            {prescription.createdAt?.toDate().toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm h-fit">
                          {prescription.status || 'Active'}
                        </span>
                      </div>

                      <div className="mb-3">
                        <p className="text-sm font-medium text-gray-700">Diagnosis:</p>
                        <p className="text-gray-900">{prescription.diagnosis}</p>
                      </div>

                      <div className="mb-3">
                        <p className="text-sm font-medium text-gray-700 mb-2">Medications:</p>
                        <div className="space-y-2">
                          {prescription.medicines?.map((med: any, idx: number) => (
                            <div key={idx} className="bg-gray-50 p-3 rounded border">
                              <p className="font-medium">{med.medicineName}</p>
                              <p className="text-sm text-gray-600">
                                {med.dosage} • {med.frequency} • {med.duration}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {prescription.notes && (
                        <div className="border-t pt-3">
                          <p className="text-sm font-medium text-gray-700">Notes:</p>
                          <p className="text-sm text-gray-600">{prescription.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
