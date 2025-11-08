import { useState, useEffect } from 'react'
import './index.css'

import { LoginScreen } from './components/LoginScreen2'
import { DoctorSignup } from './components/DoctorSignup'
import { HomeScreen } from './components/HomeScreen'
import { PatientAccessScreen } from './components/PatientAccessScreen'
import { PatientHistoryScreen } from './components/PatientHistoryScreen'
import { PrescriptionForm } from './components/PrescriptionFormScreen'
import { ReportUpload } from './components/ReportUpload'

type Screen = 'login' | 'signup' | 'home' | 'patientAccess' | 'patientHistory' | 'prescriptionForm' | 'reportUpload'
type Language = 'English' | 'Hindi' | 'Malayalam'

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('login')
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('English')
  const [selectedPatient, setSelectedPatient] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const handleLogout = () => {
    console.log('🚪 Logging out...')
    
    localStorage.removeItem('sessionId')
    localStorage.removeItem('doctorId')
    localStorage.removeItem('doctorName')
    localStorage.removeItem('doctorPhone')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('loginTime')
    localStorage.removeItem('currentPatient')
    
    setSelectedPatient(null)
    setCurrentScreen('login')
  }

  useEffect(() => {
    const checkSession = () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn')
      const sessionId = localStorage.getItem('sessionId')
      const loginTime = localStorage.getItem('loginTime')
      
      if (isLoggedIn === 'true' && sessionId && loginTime) {
        const sessionAge = Date.now() - parseInt(loginTime)
        const eightHours = 8 * 60 * 60 * 1000
        
        if (sessionAge < eightHours) {
          console.log('✅ Valid session found, restoring login')
          setCurrentScreen('home')
          
          const currentPatientStr = localStorage.getItem('currentPatient')
          if (currentPatientStr) {
            try {
              const patientData = JSON.parse(currentPatientStr)
              setSelectedPatient(patientData)
              console.log('✅ Restored patient context:', patientData.name)
            } catch (e) {
              console.error('Failed to restore patient data:', e)
            }
          }
        } else {
          console.log('⚠️ Session expired, clearing...')
          handleLogout()
        }
      }
      
      setLoading(false)
    }
    
    checkSession()
  }, [])

  const handleLogin = () => {
    console.log('✅ Login successful')
    setCurrentScreen('home')
  }

  const handleSignup = () => {
    console.log('📝 Navigating to signup')
    setCurrentScreen('signup')
  }

  const handleSignupSuccess = () => {
    console.log('✅ Signup successful')
    alert('Account created! Please wait for admin verification before logging in.')
    setCurrentScreen('login')
  }

  const handleLanguageSelect = () => {
    const languages: Language[] = ['English', 'Hindi', 'Malayalam']
    const currentIndex = languages.indexOf(selectedLanguage)
    const nextIndex = (currentIndex + 1) % languages.length
    setSelectedLanguage(languages[nextIndex])
  }

  const handleLanguageChange = (lang: string) => {
    setSelectedLanguage(lang as Language)
  }

  const handlePatientAccessGranted = (patientData: any) => {
    console.log('✅ Patient access granted:', patientData.name, '| CustomId:', patientData.customId)
    
    setSelectedPatient(patientData)
    localStorage.setItem('currentPatient', JSON.stringify(patientData))
    
    setCurrentScreen('patientHistory')
  }

  const handleBackToHome = () => {
    console.log('⬅️ Back to home, patient context preserved')
    setCurrentScreen('home')
  }

  const handlePrescriptionFormOpen = () => {
    if (!selectedPatient) {
      const currentPatientStr = localStorage.getItem('currentPatient')
      if (currentPatientStr) {
        try {
          const patientData = JSON.parse(currentPatientStr)
          setSelectedPatient(patientData)
          setCurrentScreen('prescriptionForm')
          console.log('✅ Restored patient for prescription:', patientData.name)
        } catch (e) {
          alert('⚠️ Please access a patient first using "Patient Access"')
        }
      } else {
        alert('⚠️ Please access a patient first using "Patient Access"')
      }
    } else {
      setCurrentScreen('prescriptionForm')
    }
  }

  const handleReportUploadOpen = () => {
    if (!selectedPatient) {
      const currentPatientStr = localStorage.getItem('currentPatient')
      if (currentPatientStr) {
        try {
          const patientData = JSON.parse(currentPatientStr)
          setSelectedPatient(patientData)
          setCurrentScreen('reportUpload')
          console.log('✅ Restored patient for report upload:', patientData.name)
        } catch (e) {
          alert('⚠️ Please access a patient first using "Patient Access"')
        }
      } else {
        alert('⚠️ Please access a patient first using "Patient Access"')
      }
    } else {
      setCurrentScreen('reportUpload')
    }
  }

  const handleClearPatient = () => {
    console.log('🗑️ Clearing patient context')
    setSelectedPatient(null)
    localStorage.removeItem('currentPatient')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {currentScreen === 'login' && (
        <LoginScreen
          onLogin={handleLogin}
          onSignup={handleSignup}
          onLanguageSelect={handleLanguageSelect}
          selectedLanguage={selectedLanguage}
        />
      )}

      {currentScreen === 'signup' && (
        <DoctorSignup
          onBack={() => setCurrentScreen('login')}
          onSignupSuccess={handleSignupSuccess}
          selectedLanguage={selectedLanguage}
        />
      )}

      {currentScreen === 'home' && (
        <HomeScreen
          onPatientAccess={() => setCurrentScreen('patientAccess')}
          onPrescriptionForm={handlePrescriptionFormOpen}
          onReportUpload={handleReportUploadOpen}
          onLogout={handleLogout}
          selectedLanguage={selectedLanguage}
          onLanguageSelect={handleLanguageChange}
          currentPatient={selectedPatient}
          onClearPatient={handleClearPatient}
        />
      )}

      {currentScreen === 'patientAccess' && (
        <PatientAccessScreen
          onBack={handleBackToHome}
          onAccessHistory={handlePatientAccessGranted}
          selectedLanguage={selectedLanguage}
          onLanguageSelect={handleLanguageSelect}
        />
      )}

      {currentScreen === 'patientHistory' && selectedPatient && (
        <PatientHistoryScreen
          onBack={handleBackToHome}
          selectedLanguage={selectedLanguage}
          onLanguageSelect={handleLanguageChange}
        />
      )}

      {currentScreen === 'prescriptionForm' && selectedPatient && (
        <PrescriptionForm
          patientUID={selectedPatient.customId}
          patientName={selectedPatient.name}
          onBack={handleBackToHome}
        />
      )}

      {currentScreen === 'reportUpload' && selectedPatient && (
        <ReportUpload
          patientCustomId={selectedPatient.customId}
          patientName={selectedPatient.name}
          onBack={handleBackToHome}
        />
      )}
    </div>
  )
}

export default App
