import { collection, query, where, getDocs, Timestamp, updateDoc, doc } from 'firebase/firestore'
import { db } from './config'

export async function validateSession(): Promise<{ valid: boolean; doctorId: string | null }> {
  const sessionId = localStorage.getItem('sessionId')
  const doctorId = localStorage.getItem('doctorId')
  const loginTime = localStorage.getItem('loginTime')
  
  if (!sessionId || !doctorId || !loginTime) {
    return { valid: false, doctorId: null }
  }
  
  // Check if session expired (8 hours)
  const sessionAge = Date.now() - parseInt(loginTime)
  if (sessionAge > 8 * 60 * 60 * 1000) {
    console.log('❌ Session expired')
    return { valid: false, doctorId: null }
  }
  
  try {
    // Verify session exists in Firestore
    const sessionQuery = query(
      collection(db, 'activeSessions'),
      where('__name__', '==', sessionId),
      where('active', '==', true)
    )
    
    const sessionSnapshot = await getDocs(sessionQuery)
    
    if (sessionSnapshot.empty) {
      console.log('❌ Invalid session')
      return { valid: false, doctorId: null }
    }
    
    const sessionData = sessionSnapshot.docs[0].data()
    
    // Check if session expired in Firestore
    if (sessionData.expiresAt.toDate() < new Date()) {
      // Mark session as inactive
      await updateDoc(doc(db, 'activeSessions', sessionId), {
        active: false,
        endedAt: Timestamp.now()
      })
      console.log('❌ Session expired in Firestore')
      return { valid: false, doctorId: null }
    }
    
    console.log('✅ Valid session for doctor:', sessionData.doctorId)
    return { valid: true, doctorId: sessionData.doctorId }
    
  } catch (error) {
    console.error('Session validation error:', error)
    return { valid: false, doctorId: null }
  }
}

export function clearSession() {
  localStorage.removeItem('sessionId')
  localStorage.removeItem('doctorId')
  localStorage.removeItem('doctorName')
  localStorage.removeItem('doctorPhone')
  localStorage.removeItem('isLoggedIn')
  localStorage.removeItem('loginTime')
}
