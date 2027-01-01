"use client";
import {createContext,useContext,type ReactNode} from "react";
import {SignOutButton,useAuth} from "@clerk/nextjs";

// Server layout supplies configuration state without sending Clerk secrets to the client.
// Never call Clerk hooks outside its provider: unauthenticated prototypes still work.
const AccountConfiguration=createContext(false);
export function AccountNavigationProvider({configured,children}:{configured:boolean;children:ReactNode}) {
  return <AccountConfiguration.Provider value={configured}>{children}</AccountConfiguration.Provider>;
}
function ConnectedAccountAction({showSignup}:{showSignup:boolean}) {
  const {isLoaded,isSignedIn}=useAuth();
  if(!isLoaded)return null;
  if(isSignedIn)return <SignOutButton redirectUrl="/"><button className="nav-signup account-sign-out" type="button">Sign out</button></SignOutButton>;
  return showSignup?<a className="nav-signup" href="/sign-up">Sign up</a>:null;
}
export function AccountAction({showSignup=false}:{showSignup?:boolean}) {
  const configured=useContext(AccountConfiguration);
  return configured?<ConnectedAccountAction showSignup={showSignup}/>:showSignup?<a className="nav-signup" href="/sign-up">Sign up</a>:null;
}
