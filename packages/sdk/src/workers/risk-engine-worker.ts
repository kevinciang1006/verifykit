import { expose } from 'comlink'
import { calculateRisk } from './risk-engine'

expose({ calculateRisk })
