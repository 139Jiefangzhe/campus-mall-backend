/**
 * ============================================================================
 * 模块名称: M4 学生管理插件 - GraphQL Schema 扩展
 * 模块描述: 定义学生相关的GraphQL类型、查询和变更
 * 作者: Campus Mall Team
 * 创建日期: 2025-05-13
 * ============================================================================
 */

/**
 * Shop API Schema 扩展
 * 面向小程序端：查询学生列表、新增/修改/删除学生、设置默认学生
 */
export const studentShopSchema = `
"""学生信息"""
type Student {
  id: ID!
  name: String!
  schoolId: String!
  schoolName: String!
  grade: String!
  class: String!
  roomNumber: String
  isDefault: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

"""创建学生输入"""
input CreateStudentInput {
  name: String!
  schoolId: String!
  schoolName: String!
  grade: String!
  class: String!
  roomNumber: String
}

"""更新学生输入"""
input UpdateStudentInput {
  name: String
  schoolId: String
  schoolName: String
  grade: String
  class: String
  roomNumber: String
}

extend type Query {
  """查询当前家长绑定的所有学生列表"""
  students: [Student!]!

  """根据ID查询学生"""
  student(id: ID!): Student

  """查询当前默认学生"""
  activeStudent: Student
}

extend type Mutation {
  """新增学生"""
  createStudent(input: CreateStudentInput!): Student!

  """更新学生信息"""
  updateStudent(id: ID!, input: UpdateStudentInput!): Student!

  """删除学生"""
  deleteStudent(id: ID!): Boolean!

  """设置默认学生"""
  setDefaultStudent(id: ID!): Student!
}
`;

/**
 * Admin API Schema 扩展
 * 面向管理后台：支持分页、筛选、排序的学生管理
 */
export const studentAdminSchema = `
"""学生列表结果"""
type StudentList {
  items: [Student!]!
  totalItems: Int!
}

"""学生筛选参数"""
input StudentFilterParameter {
  name: StringOperators
  schoolId: StringOperators
  schoolName: StringOperators
  grade: StringOperators
  class: StringOperators
  roomNumber: StringOperators
  isDefault: BooleanOperators
  createdAt: DateOperators
  updatedAt: DateOperators
}

"""学生排序参数"""
input StudentSortParameter {
  id: SortOrder
  name: SortOrder
  schoolId: SortOrder
  schoolName: SortOrder
  grade: SortOrder
  class: SortOrder
  createdAt: SortOrder
  updatedAt: SortOrder
}

"""学生列表查询选项"""
input StudentListOptions {
  skip: Int
  take: Int
  filter: StudentFilterParameter
  sort: StudentSortParameter
}

extend type Query {
  """Admin：查询学生列表（支持分页、筛选、排序）"""
  studentsAdmin(options: StudentListOptions): StudentList!

  """Admin：根据ID查询学生"""
  studentAdmin(id: ID!): Student
}

extend type Mutation {
  """Admin：创建学生"""
  createStudentAdmin(input: CreateStudentInput!): Student!

  """Admin：更新学生"""
  updateStudentAdmin(id: ID!, input: UpdateStudentInput!): Student!

  """Admin：删除学生"""
  deleteStudentAdmin(id: ID!): DeletionResponse!
}
`;
