import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'CeylonBridge.lk',description:'Sell your crafts abroad, at a fair price'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
