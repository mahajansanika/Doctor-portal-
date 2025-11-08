import { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { 
  FileText, 
  LogOut, 
  Globe, 
  Users,
  X,
  CheckCircle,
  Upload
} from 'lucide-react'

interface HomeScreenProps {
  onPatientAccess: () => void
  onPrescriptionForm: () => void
  onReportUpload: () => void  // ✅ NEW PROP
  onLogout: () => void
  selectedLanguage: string
  onLanguageSelect: (lang: string) => void
  currentPatient?: any
  onClearPatient?: () => void
}

const translations = {
  English: {
    welcome: "Welcome, Doctor!",
    dashboard: "Doctor Dashboard",
    patientAccess: "Patient Access",
    patientAccessDesc: "Request access to view patient records",
    prescriptionForm: "Write Prescription",
    prescriptionFormDesc: "Create new prescription for patient",
    uploadReport: "Upload Report",
    uploadReportDesc: "Upload medical reports for patient",
    logout: "Logout",
    currentlyAccessed: "Currently Accessed Patient",
    clearAccess: "Clear Patient Access",
    accessPatientFirst: "Access a patient first"
  },
  Hindi: {
    welcome: "स्वागत है, डॉक्टर!",
    dashboard: "डॉक्टर डैशबोर्ड",
    patientAccess: "रोगी एक्सेस",
    patientAccessDesc: "रोगी रिकॉर्ड देखने के लिए एक्सेस का अनुरोध करें",
    prescriptionForm: "प्रिस्क्रिप्शन लिखें",
    prescriptionFormDesc: "रोगी के लिए नया प्रिस्क्रिप्शन बनाएं",
    uploadReport: "रिपोर्ट अपलोड करें",
    uploadReportDesc: "रोगी के लिए मेडिकल रिपोर्ट अपलोड करें",
    logout: "लॉगआउट",
    currentlyAccessed: "वर्तमान में एक्सेस किए गए रोगी",
    clearAccess: "रोगी एक्सेस साफ़ करें",
    accessPatientFirst: "पहले एक रोगी तक पहुंचें"
  },
  Malayalam: {
    welcome: "സ്വാഗതം, ഡോക്ടർ!",
    dashboard: "ഡോക്ടർ ഡാഷ്‌ബോർഡ്",
    patientAccess: "രോഗി ആക്‌സസ്",
    patientAccessDesc: "രോഗി റെക്കോർഡുകൾ കാണാൻ ആക്‌സസ് അഭ്യർത്ഥിക്കുക",
    prescriptionForm: "കുറിപ്പടി എഴുതുക",
    prescriptionFormDesc: "രോഗിക്കായി പുതിയ കുറിപ്പടി സൃഷ്ടിക്കുക",
    uploadReport: "റിപ്പോർട്ട് അപ്‌ലോഡ് ചെയ്യുക",
    uploadReportDesc: "രോഗിക്കായി മെഡിക്കൽ റിപ്പോർട്ടുകൾ അപ്‌ലോഡ് ചെയ്യുക",
    logout: "ലോഗൗട്ട്",
    currentlyAccessed: "നിലവിൽ ആക്‌സസ് ചെയ്ത രോഗി",
    clearAccess: "രോഗി ആക്‌സസ് മായ്ക്കുക",
    accessPatientFirst: "ആദ്യം ഒരു രോഗിയെ ആക്‌സസ് ചെയ്യുക"
  }
}

export function HomeScreen({ 
  onPatientAccess, 
  onPrescriptionForm,
  onReportUpload,  // ✅ NEW PROP
  onLogout,
  selectedLanguage,
  onLanguageSelect,
  currentPatient,
  onClearPatient
}: HomeScreenProps) {
  const t = translations[selectedLanguage as keyof typeof translations] || translations.English
  const doctorName = localStorage.getItem('doctorName') || 'Doctor'

  const handleLanguageChange = () => {
    const languages = ['English', 'Hindi', 'Malayalam']
    const currentIndex = languages.indexOf(selectedLanguage)
    const nextIndex = (currentIndex + 1) % languages.length
    onLanguageSelect(languages[nextIndex])
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{t.welcome}</h1>
            <p className="text-gray-600">Dr. {doctorName}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleLanguageChange}>
              <Globe className="w-4 h-4 mr-2" />
              {selectedLanguage}
            </Button>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              {t.logout}
            </Button>
          </div>
        </div>

        {/* Patient Context Indicator */}
        {currentPatient && (
          <Card className="mb-6 border-green-300 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="font-semibold text-green-900">{t.currentlyAccessed}</p>
                    <p className="text-sm text-green-700">
                      {currentPatient.name} ({currentPatient.customId}) • {currentPatient.relation || 'Self'}
                    </p>
                  </div>
                </div>
                {onClearPatient && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={onClearPatient}
                    className="text-green-700 hover:text-green-900"
                  >
                    <X className="w-4 h-4 mr-1" />
                    {t.clearAccess}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Actions - 3 CARDS */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Card 1: Patient Access */}
          <Card 
            className="cursor-pointer hover:shadow-xl transition-shadow"
            onClick={onPatientAccess}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-6 h-6 text-blue-600" />
                {t.patientAccess}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">{t.patientAccessDesc}</p>
            </CardContent>
          </Card>

          {/* Card 2: Write Prescription */}
          <Card 
            className={`cursor-pointer transition-shadow ${
              currentPatient 
                ? 'hover:shadow-xl border-blue-300' 
                : 'opacity-50 cursor-not-allowed'
            }`}
            onClick={onPrescriptionForm}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-6 h-6 text-green-600" />
                {t.prescriptionForm}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">{t.prescriptionFormDesc}</p>
              {!currentPatient && (
                <p className="text-orange-600 text-xs mt-2">
                  ⚠️ {t.accessPatientFirst}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Card 3: Upload Report - NEW */}
          <Card 
            className={`cursor-pointer transition-shadow ${
              currentPatient 
                ? 'hover:shadow-xl border-purple-300' 
                : 'opacity-50 cursor-not-allowed'
            }`}
            onClick={onReportUpload}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-6 h-6 text-purple-600" />
                {t.uploadReport}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 text-sm">{t.uploadReportDesc}</p>
              {!currentPatient && (
                <p className="text-orange-600 text-xs mt-2">
                  ⚠️ {t.accessPatientFirst}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
