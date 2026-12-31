import React,{createContext,useContext,useLayoutEffect,useMemo,useState} from 'react'
import {translator} from './translations.js'

const Language=createContext(null)
const key='JustMusic.language'
export function useLanguage() {
  return useContext(Language)
}

export function LanguageProvider({children}) {
  const [language,setLanguage]=useState(()=>{
    try {return localStorage.getItem(key)==='en'?'en':'es'} catch {return 'es'}
  })
  useLayoutEffect(()=>{
    document.documentElement.lang=language
    try {localStorage.setItem(key,language)} catch { /* The setting still works for this tab. */ }
  },[language])
  const value=useMemo(()=>({language,setLanguage,tr:translator(language)}),[language])
  return <Language.Provider value={value}>{children}</Language.Provider>
}
