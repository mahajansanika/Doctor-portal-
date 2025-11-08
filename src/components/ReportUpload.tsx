import { useState } from 'react'
import { collection, addDoc, Timestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Upload, FileText, CheckCircle, ArrowLeft, AlertCircle } from 'lucide-react'

interface ReportUploadProps {
  patientCustomId: string
  patientName: string
  onBack: () => void
}

export function ReportUpload({ patientCustomId, patientName, onBack }: ReportUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [reportType, setReportType] = useState('')
  const [notes, setNotes] = useState('')
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      
      // ✅ Validate file size (max 5MB for Base64)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        return
      }
      
      setSelectedFile(file)
      setError('')
    }
  }

  // ✅ Convert file to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = error => reject(error)
    })
  }

  const handleUpload = async () => {
    if (!selectedFile || !reportType) {
      setError('Please select a file and enter report type')
      return
    }

    try {
      setUploading(true)
      setError('')

      console.log('📤 Converting file to Base64...')

      // ✅ Convert file to Base64 string
      const base64File = await fileToBase64(selectedFile)

      console.log('✅ File converted, saving to Firestore...')

      // ✅ Save to Firestore (NO STORAGE NEEDED!)
      const doctorId = localStorage.getItem('doctorId')
      const doctorName = localStorage.getItem('doctorName')

      await addDoc(collection(db, 'medicalReports'), {
        patientCustomId,
        patientName,
        reportType,
        fileName: selectedFile.name,
        fileData: base64File, // ✅ Base64 data stored in Firestore
        fileSize: selectedFile.size,
        fileType: selectedFile.type,
        uploadedBy: doctorName,
        doctorUID: doctorId,
        notes,
        createdAt: Timestamp.now()
      })

      console.log('✅ Report saved to Firestore')
      setSuccess(true)
      
      setTimeout(() => {
        onBack()
      }, 2000)

    } catch (error: any) {
      console.error('Upload error:', error)
      setError('Failed to upload report: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Report Uploaded Successfully!</h2>
            <p className="text-gray-600">Patient can now view this report</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Medical Report
            </CardTitle>
            <p className="text-sm text-gray-600">For: {patientName} (ID: {patientCustomId})</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                {error}
              </div>
            )}

            <div>
              <label className="block mb-2 font-medium">Report Type *</label>
              <Input
                placeholder="e.g., Blood Test, X-Ray, MRI, CT Scan"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-2 font-medium">Upload File *</label>
              <Input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
              />
              {selectedFile && (
                <div className="mt-2 p-3 bg-blue-50 rounded-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-gray-600">
                      Size: {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Supported formats: PDF, JPG, PNG (Max 5MB)
              </p>
            </div>

            <div>
              <label className="block mb-2 font-medium">Notes (Optional)</label>
              <textarea
                className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                placeholder="Additional notes about this report..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button 
              onClick={handleUpload} 
              disabled={!selectedFile || !reportType || uploading}
              className="w-full"
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Report
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
