import { Collection, Db, MongoClient } from "mongodb";
import { Employee } from "../model/dto-types/Employee.ts";
import EmployeesService from "./EmployeesService.ts";
import { EmployeeAlreadyExistsError, EmployeeNotFoundError } from "../model/error-types/employee-error.ts";
import { getId } from "../utils/service-helpers.ts";
export default abstract class AbstractEmployeesServiceMongo implements EmployeesService {
    client: MongoClient;
    db: Db;
    collection: Collection<Employee>;
    constructor(uri: string, private dbName: string, private collectionName: string) {
        this.client = new MongoClient(uri);
    }
    async init(): Promise<void> {
        await this.client.connect();
        this.db = this.client.db(this.dbName);
        this.collection = this.db.collection(this.collectionName);
        await this.collection.createIndex({id: 1},{unique: true});
        await this.collection.createIndex({department: "hashed"})
    }
    async addEmployee(empl: Employee): Promise<Employee> {
        empl.id=empl.id?empl.id:getId();
        try {
            await this.collection.insertOne({...empl});
        }catch(e){
            throw new EmployeeAlreadyExistsError(empl.id);
        }
        return empl;
    }
    async getAll(department?: string): Promise<Employee[]> {
        const filter=department?{department}:{};
        const res=await this.collection.find(filter).toArray();
        return res.map((e)=>{const {_id,...em}=e;return em});
    }
    async updateEmployee(id: string, empl: Partial<Employee>): Promise<Employee> {
        try {
            await this.collection.updateOne({id},{$set:{...empl}});
        }catch{
            throw new EmployeeNotFoundError(id);
        }
        const e=await this.getEmployee(id);
        return e;
    }
    async deleteEmployee(id: string): Promise<Employee> {
        const e=await this.getEmployee(id);
        await this.collection.deleteOne({id});
        return e;
    }
    async getEmployee(id: string): Promise<Employee> {
        const res=await this.collection.findOne({id});
        if (!res) throw new EmployeeNotFoundError(id);
        const {_id,...empl}=res;
        return empl;
    }
    async save(): Promise<void> {
        await this.client.close()
    }
}