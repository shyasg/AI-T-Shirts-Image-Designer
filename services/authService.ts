
import { UserProfile } from '../types';

/**
 * MOCK AUTH SERVICE
 * In a real production environment, you would use:
 * import { getAuth, createUserWithEmailAndPassword, etc } from 'firebase/auth';
 */

class AuthService {
  private currentUser: UserProfile | null = null;

  constructor() {
    const saved = localStorage.getItem('threadstudio_user');
    if (saved) this.currentUser = JSON.parse(saved);
  }

  async login(email: string, pass: string): Promise<UserProfile> {
    // Simulating API delay
    await new Promise(r => setTimeout(r, 800));
    
    // In this mock, we just generate a user based on email
    const user: UserProfile = {
      id: Math.random().toString(36).substr(2, 9),
      email: email,
      displayName: email.split('@')[0]
    };
    
    this.currentUser = user;
    this.save();
    return user;
  }

  async signup(email: string, pass: string, displayName: string): Promise<UserProfile> {
    // Simulating API delay
    await new Promise(r => setTimeout(r, 1200));
    
    // In signup, we just return the user to confirm success
    // but we do NOT set this.currentUser so the user is forced to log in
    const user: UserProfile = {
      id: Math.random().toString(36).substr(2, 9),
      email: email,
      displayName: displayName
    };
    
    return user;
  }

  async logout() {
    this.currentUser = null;
    localStorage.removeItem('threadstudio_user');
  }

  getUser() {
    return this.currentUser;
  }

  private save() {
    if (this.currentUser) {
      localStorage.setItem('threadstudio_user', JSON.stringify(this.currentUser));
    }
  }
}

export const authService = new AuthService();
