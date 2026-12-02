import {BrowserRouter, Route, Routes ,Navigate} from 'react-router-dom'

//pages & components import
import Home from './pages/Home';
import Navbar from './components/Navbar';
import GymChatbot from './components/GymChatbot';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { useAuthContext } from './hooks/useAuthContext';




function App() {
  const {user} = useAuthContext()
  return (
    <div className="App">
      <BrowserRouter>
      <Navbar/>
      <div className='pages'>
           <Routes>
            <Route path='/'
             element={user ? <Home/> : <Navigate to="/login"/>}/>
            <Route path='/login' 
             element={!user ?<Login/> : <Navigate to="/"/>}/>
            <Route path='/signup'
             element={!user? <Signup/> : <Navigate to="/"/>}/>
            <Route path='*'
             element={<Navigate to="/"/>}/>
           </Routes>
      </div>
      <GymChatbot />
      </BrowserRouter>
      
    </div>
  );
}

export default App;
