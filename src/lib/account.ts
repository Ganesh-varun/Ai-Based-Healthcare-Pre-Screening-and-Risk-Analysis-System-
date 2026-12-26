'use client';
import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';

const api = process.env.NEXT_PUBLIC_API_URL;
export function headers(){
    return {Authorization:'Bearer '+(sessionStorage.getItem('session') ?? '')};
}
export function useSignOut(){
 const router=useRouter();
 return async function signOut(){
    const auth = headers();
    sessionStorage.removeItem('session');
    sessionStorage.removeItem('demoContact');
    try {
        await fetch(api+'/api/auth/logout',{method:'POST',headers:auth,signal:AbortSignal.timeout(5000)});
    } catch {console.warn('Remote logout unavailable. Session expires automatically.')} finally {router.replace('/login')}
 }
}
export function useAccount(action:'login'|'signup'){
    const router=useRouter();
    const [error,setError]=useState('');
    const [busy,setBusy]=useState(false);
    async function submit(event:FormEvent<HTMLFormElement>){
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            const result=await fetch(api+'/api/auth/'+action,{
                method:'POST',headers:{'Content-Type':'application/json'},
                body:JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
                signal:AbortSignal.timeout(45000)
            });
            const data=await result.json();
            if (!result.ok) return setError(data.error || 'Please try again.');
            if(action==='signup') return router.replace('/login?created=1');
            sessionStorage.setItem('session',data.token);
            router.replace(data.role==='admin'?'/admin':'/');
        } catch {setError('Account service unavailable. Try again later.')}
        finally {setBusy(false)}
    }
    return {submit,busy,error};
}
